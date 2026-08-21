import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Registration } from '@/models/Registration';
import { Event } from '@/models/Event';

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    // Find all expired pending registrations
    const expiredRegistrations = await Registration.find({
      paymentStatus: 'pending',
      expiresAt: { $lt: new Date() }
    });

    if (expiredRegistrations.length === 0) {
      return NextResponse.json({ success: true, message: 'No expired carts found', count: 0 });
    }

    let cleanedCount = 0;

    for (const reg of expiredRegistrations) {
      // Delete the registration
      await Registration.deleteOne({ _id: reg._id });

      // Decrement the event registeredCount
      await Event.updateOne(
        { _id: reg.eventId },
        { $inc: { registeredCount: -1 } }
      );
      
      cleanedCount++;
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Cleaned up expired carts',
      count: cleanedCount 
    });

  } catch (error) {
    console.error('Cleanup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
