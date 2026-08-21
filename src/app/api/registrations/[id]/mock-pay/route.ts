import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import { Registration } from '@/models/Registration';
import { Event } from '@/models/Event';
import crypto from 'crypto';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await dbConnect();
    const authResult = requireAuth(req, 'attendee');
    if (authResult instanceof NextResponse) return authResult;

    const registrationId = params.id;
    if (!/^[0-9a-fA-F]{24}$/.test(registrationId)) {
      return NextResponse.json({ error: 'Invalid registration ID' }, { status: 400 });
    }

    const registration = await Registration.findOne({
      _id: registrationId,
      attendeeId: authResult.userId,
    }).populate('eventId');

    if (!registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    if (registration.paymentStatus !== 'pending') {
      return NextResponse.json({ error: 'Registration is not pending payment' }, { status: 400 });
    }

    if (registration.expiresAt && registration.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Registration session expired' }, { status: 400 });
    }

    // Simulate network latency for mock payment gateway
    await new Promise(r => setTimeout(r, 1500));

    // Atomically update
    const mockPaymentId = `mock_tx_${crypto.randomUUID()}`;
    const amountPaid = (registration.eventId as any).price;

    const updated = await Registration.findOneAndUpdate(
      { _id: registrationId, paymentStatus: 'pending' },
      { 
        $set: { 
          paymentStatus: 'paid', 
          mockPaymentId,
          amountPaid 
        } 
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Payment processing failed' }, { status: 409 });
    }

    return NextResponse.json({ success: true, registration: updated });

  } catch (error) {
    console.error('Mock pay error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
