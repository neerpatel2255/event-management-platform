import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import { Registration } from '@/models/Registration';
import { User } from '@/models/User';
import { CheckinAttemptLog } from '@/models/CheckinAttemptLog';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = requireAuth(req, 'organizer');
    if (authResult instanceof NextResponse) return authResult;

    await dbConnect();
    const { id } = params;
    const body = await req.json();
    const { qrToken, clientScannedAt, station = 'Main Entrance' } = body;

    if (!qrToken) {
      return NextResponse.json({ error: 'qrToken is required' }, { status: 400 });
    }

    const scanDate = clientScannedAt ? new Date(clientScannedAt) : new Date();
    const source = clientScannedAt ? 'offline-sync' : 'online';

    // Ensure User model is loaded for populate
    User.schema;

    // ATOMIC GUARANTEE:
    // By filtering for both `checkedIn: false` and `tokenUsed: false` in the query,
    // and setting both to true in the same operation, we guarantee that:
    // 1. A user cannot be checked in twice (no duplicate check-in).
    // 2. A specific QR code token can only be used exactly once (no reused QR).
    // This single atomic operation safely covers both conditions.
    const registration = await Registration.findOneAndUpdate(
      { 
        _id: id, 
        qrToken, 
        checkedIn: false, 
        tokenUsed: false,
        paymentStatus: { $in: ['not_required', 'paid'] }
      },
      { 
        $set: { 
          checkedIn: true, 
          checkedInAt: scanDate, 
          checkedInStation: station,
          tokenUsed: true
        } 
      },
      { returnDocument: 'after' }
    ).populate('attendeeId');

    if (!registration) {
      const existingReg = await Registration.findById(id).populate('attendeeId');
      if (!existingReg) {
        return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
      }

      if (existingReg.qrToken !== qrToken) {
        await CheckinAttemptLog.create({
          registrationId: id,
          eventId: existingReg.eventId,
          station,
          attemptedAt: scanDate,
          source,
          result: 'invalid-token',
        });
        return NextResponse.json({ error: 'Invalid QR Token' }, { status: 400 });
      }

      if (existingReg.paymentStatus === 'pending' || existingReg.paymentStatus === 'failed') {
        await CheckinAttemptLog.create({
          registrationId: id,
          eventId: existingReg.eventId,
          station,
          attemptedAt: scanDate,
          source,
          result: 'invalid-payment-status',
        });
        return NextResponse.json({ error: `Cannot check in. Payment status: ${existingReg.paymentStatus}` }, { status: 402 });
      }

      if (existingReg.checkedIn) {
        await CheckinAttemptLog.create({
          registrationId: id,
          eventId: existingReg.eventId,
          station,
          attemptedAt: scanDate,
          source,
          result: 'duplicate-rejected',
        });
        return NextResponse.json(
          { error: `Already checked in at ${existingReg.checkedInStation || 'unknown station'}` }, 
          { status: 409 }
        );
      }
      
      return NextResponse.json({ error: 'Check-in failed' }, { status: 400 });
    }

    await CheckinAttemptLog.create({
      registrationId: id,
      eventId: registration.eventId,
      station,
      attemptedAt: scanDate,
      source,
      result: 'success',
    });

    // Broadcast checkin event via internal webhook to the socket server
    try {
      await fetch(process.env.NEXT_PUBLIC_SOCKET_WEBHOOK_URL || 'http://localhost:3001/broadcast-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: registration.eventId.toString(),
          registrationId: id,
          attendeeName: (registration.attendeeId as any).name,
          checkedInAt: scanDate.toISOString()
        })
      });
    } catch (e) {
      console.error('Failed to broadcast checkin to socket server', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Check-in successful',
      attendee: registration.attendeeId,
    });
  } catch (error) {
    console.error('Check-in error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
