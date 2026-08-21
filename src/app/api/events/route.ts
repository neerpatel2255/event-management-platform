import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/models/Event';
import { requireAuth } from '@/lib/auth';

import { z } from 'zod';

const eventSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  date: z.string().refine((val) => !isNaN(Date.parse(val)) && new Date(val) > new Date(), {
    message: 'Date must be a valid future ISO date',
  }),
  capacity: z.coerce.number().int().positive().min(1),
  location: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    
    const authResult = requireAuth(req, 'organizer');
    if (authResult instanceof NextResponse) return authResult;

    const body = await req.json();
    
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { name, description, date, capacity, location } = parsed.data;

    const event = await Event.create({
      name,
      description: description || '',
      date: new Date(date),
      capacity,
      location: location || 'TBA',
      organizerId: authResult.userId,
    });

    return NextResponse.json({ message: 'Event created successfully', event }, { status: 201 });
  } catch (error) {
    console.error('Create event error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const mine = searchParams.get('mine');

    if (mine === 'true') {
      // Require 'organizer' role for fetching own events
      const authResult = requireAuth(req, 'organizer');
      if (authResult instanceof NextResponse) return authResult;

      const events = await Event.find({ organizerId: authResult.userId }).sort({ createdAt: -1 });
      return NextResponse.json({ events });
    }

    // Public list
    const events = await Event.find().populate('organizerId', 'name').sort({ date: 1 });
    return NextResponse.json({ events });
  } catch (error) {
    console.error('Get events error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
