import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Registration } from '@/models/Registration';
import { Event } from '@/models/Event';
import { requireAuth } from '@/lib/auth';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await dbConnect();
    const authResult = requireAuth(req, 'attendee');
    if (authResult instanceof NextResponse) return authResult;

    const registrationId = params.id;
    if (!/^[0-9a-fA-F]{24}$/.test(registrationId)) {
      return NextResponse.json({ error: 'Invalid registration ID' }, { status: 400 });
    }

    // Find the registration first to get the eventId and ensure it belongs to the user
    const registration = await Registration.findOne({
      _id: registrationId,
      attendeeId: authResult.userId
    });

    if (!registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const eventId = registration.eventId;

    // Atomically decrement the event registeredCount
    await Event.findOneAndUpdate(
      { _id: eventId },
      { $inc: { registeredCount: -1 } }
    );

    // Delete the registration
    await Registration.deleteOne({ _id: registrationId });

    return NextResponse.json({ success: true, message: 'Successfully unregistered' });
  } catch (error) {
    console.error('Unregister error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
