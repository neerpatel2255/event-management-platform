import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import { Registration } from '@/models/Registration';
import { Event } from '@/models/Event';
import mongoose from 'mongoose';

export async function GET(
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
      return new NextResponse('Event not found', { status: 404 });
    }

    const registrations = await Registration.find({ eventId: id }).populate('attendeeId');

    const headers = ['Name', 'Email', 'Registered At', 'Checked In', 'Checked In At', 'Station'];
    
    const escapeCsv = (field: any) => {
      if (field === null || field === undefined) return '';
      const str = String(field);
      if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = registrations.map(reg => {
      const attendee = reg.attendeeId as any;
      const r = reg as any;
      return [
        attendee?.name || 'Unknown',
        attendee?.email || 'Unknown',
        r.createdAt ? new Date(r.createdAt).toISOString() : '',
        r.checkedIn ? 'Yes' : 'No',
        r.checkedInAt ? new Date(r.checkedInAt).toISOString() : '',
        r.checkedInStation || ''
      ].map(escapeCsv).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="event-${id}-registrations.csv"`
      }
    });

  } catch (error) {
    console.error('CSV Export Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
