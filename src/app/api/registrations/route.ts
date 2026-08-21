import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Registration from '@/models/Registration';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const authResult = requireAuth(req, 'attendee');
    if (authResult instanceof NextResponse) return authResult;

    // Fetch all registrations for this attendee
    const registrations = await Registration.find({ attendeeId: authResult.userId }).populate('eventId', 'name title date');
    
    return NextResponse.json({ registrations });
  } catch (error) {
    console.error('Get registrations error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
