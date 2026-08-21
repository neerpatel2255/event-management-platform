import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Event from '@/models/Event';
import Registration from '@/models/Registration';
import { requireAuth } from '@/lib/auth';
import crypto from 'crypto';
import QRCode from 'qrcode';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await dbConnect();
    const authResult = requireAuth(req, 'attendee');
    if (authResult instanceof NextResponse) return authResult;

    const eventId = params.id;
    if (!/^[0-9a-fA-F]{24}$/.test(eventId)) {
      return NextResponse.json({ error: 'Invalid event ID' }, { status: 400 });
    }

    // Atomic check capacity and increment
    const updatedEvent = await Event.findOneAndUpdate(
      { 
        _id: eventId, 
        $expr: { $lt: ["$registeredCount", "$capacity"] } 
      },
      { $inc: { registeredCount: 1 } },
      { returnDocument: 'after' }
    );

    if (!updatedEvent) {
      // Check if event exists to differentiate between full and not found
      const eventExists = await Event.findById(eventId);
      if (!eventExists) {
        return NextResponse.json({ error: 'Event not found' }, { status: 404 });
      }
      return NextResponse.json({ error: 'Event is full' }, { status: 409 });
    }

    // Check if already registered
    const existing = await Registration.findOne({ eventId, attendeeId: authResult.userId });
    if (existing) {
      // Rollback the increment since they are already registered
      await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
      return NextResponse.json({ error: 'Already registered' }, { status: 409 });
    }

    const qrToken = crypto.randomUUID();

    const isPaid = updatedEvent.isPaid;
    const paymentStatus = isPaid ? 'pending' : 'not_required';
    const expiresAt = isPaid ? new Date(Date.now() + 10 * 60 * 1000) : undefined; // 10 minutes

    const registration = await Registration.create({
      eventId,
      attendeeId: authResult.userId,
      qrToken,
      paymentStatus,
      expiresAt,
    });

    // Generate QR Data URL only if not pending
    let qrDataUrl = '';
    if (paymentStatus === 'not_required') {
      qrDataUrl = await QRCode.toDataURL(JSON.stringify({
        registrationId: registration._id,
        qrToken,
      }));
    }

    return NextResponse.json({ registration, qrDataUrl });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await dbConnect();
    const authResult = requireAuth(req, 'attendee');
    if (authResult instanceof NextResponse) return authResult;

    const eventId = params.id;
    const registration = await Registration.findOne({ eventId, attendeeId: authResult.userId }).populate('eventId');
    
    if (!registration) {
      return NextResponse.json({ error: 'Not registered' }, { status: 404 });
    }

    let qrDataUrl = '';
    if (registration.paymentStatus === 'not_required' || registration.paymentStatus === 'paid') {
      qrDataUrl = await QRCode.toDataURL(JSON.stringify({
        registrationId: registration._id,
        qrToken: registration.qrToken,
      }));
    }

    return NextResponse.json({ registration, qrDataUrl });
  } catch (error) {
    console.error('Fetch registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
