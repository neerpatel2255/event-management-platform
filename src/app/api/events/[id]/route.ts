import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { Registration } from '@/models/Registration';
import { User } from '@/models/User';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth';

const editEventSchema = z.object({
  name: z.string().min(3, 'Event name must be at least 3 characters'),
  description: z.string().optional(),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date format'),
  capacity: z.number().int().positive('Capacity must be a positive number'),
  location: z.string().optional(),
});
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = requireAuth(req); // Allow any authenticated user
    if (authResult instanceof NextResponse) return authResult;

    await dbConnect();
    const { id } = params;

    // Ensure User model is loaded for populate
    User.schema;

    const event = await Event.findById(id).populate('organizerId', 'name');

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // If it's the organizer who owns the event, include registrations
    const organizerIdStr = event.organizerId && (event.organizerId as any)._id 
      ? (event.organizerId as any)._id.toString() 
      : event.organizerId.toString();

    if (authResult.role === 'organizer' && organizerIdStr === authResult.userId) {
      const registrations = await Registration.find({ eventId: id }).populate(
        'attendeeId',
        'name email'
      ).sort({ createdAt: -1 });

      return NextResponse.json({
        success: true,
        event,
        registrations,
      });
    }

    // If attendee or not the owner, return just the event details
    return NextResponse.json({
      success: true,
      event,
    });
  } catch (error) {
    console.error('Fetch Event Details Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = requireAuth(req, 'organizer');
    if (authResult instanceof NextResponse) return authResult;

    await dbConnect();
    const { id } = params;

    const event = await Event.findById(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (event.organizerId.toString() !== authResult.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const parsed = editEventSchema.safeParse(body);
    
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name, description, date, capacity, location } = parsed.data;
    
    if (capacity < event.registeredCount) {
      return NextResponse.json(
        { error: `Cannot lower capacity below currently registered count (${event.registeredCount})` },
        { status: 400 }
      );
    }

    event.name = name;
    if (description !== undefined) {
      event.description = description;
    }
    event.date = new Date(date);
    event.capacity = capacity;
    if (location !== undefined) {
      event.location = location || 'TBA';
    }
    await event.save();

    return NextResponse.json({ success: true, event });
  } catch (error) {
    console.error('Edit Event Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = requireAuth(req, 'organizer');
    if (authResult instanceof NextResponse) return authResult;

    await dbConnect();
    const { id } = params;

    const event = await Event.findById(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (event.organizerId.toString() !== authResult.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Safely clean up associated registrations
    await Registration.deleteMany({ eventId: id });
    await Event.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete Event Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
