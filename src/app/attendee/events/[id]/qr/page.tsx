'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function TicketPage({ params }: { params: { id: string } }) {
  const { user, isLoading } = useSession();
  const router = useRouter();

  const [registration, setRegistration] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading) {
      if (!user || user.role !== 'attendee') {
        router.push('/login');
      } else {
        fetchTicket();
      }
    }
  }, [user, isLoading]);

  const fetchTicket = async () => {
    try {
      const res = await fetch(`/api/events/${params.id}/register`);
      const data = await res.json();
      if (res.ok) {
        setRegistration(data.registration);
        setQrDataUrl(data.qrDataUrl);
      } else {
        setError(data.error || 'Failed to load ticket');
      }
    } catch (error) {
      console.error(error);
      setError('An error occurred');
    } finally {
      setLoadingData(false);
    }
  };

  if (isLoading || loadingData) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading ticket...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white shadow rounded-lg p-6 max-w-md w-full text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Link href="/attendee/events" className="text-indigo-600 hover:text-indigo-800 font-medium">
            &larr; Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const eventName = registration?.eventId?.name || 'Event';
  const checkedIn = registration?.checkedIn || registration?.status === 'checked_in';
  const eventDate = registration?.eventId?.date 
    ? new Date(registration.eventId.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : '';
  const eventTime = registration?.eventId?.time || '';

  const handleDownloadTicket = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `ticket-${eventName.replace(/\s+/g, '-').toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleAddToCalendar = () => {
    if (!registration?.eventId) return;
    const { name, date, description } = registration.eventId;
    const startDate = new Date(date);
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // Assume 2 hours duration
    
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:${name}
DESCRIPTION:${description || ''}
DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTEND:${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.replace(/\s+/g, '-').toLowerCase()}-event.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <Link href="/attendee/events" className="inline-flex items-center text-indigo-600 hover:text-indigo-800 font-medium text-sm transition-colors">
            &larr; Back to Events
          </Link>
        </div>
        
        {/* Header Information */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2">{eventName}</h1>
          <p className="text-slate-600 font-medium">
            {eventDate} {eventTime && `• ${eventTime}`}
          </p>
        </div>

        {/* Ticket Card */}
        <div className="bg-white rounded-2xl shadow-sm border-[25px] border-blue-700 p-8 flex flex-col items-center w-full max-w-md mx-auto relative overflow-hidden">
          
          {checkedIn && (
            <div className="absolute top-0 left-0 w-full bg-emerald-500 text-white text-center py-2.5 font-bold text-sm z-10 shadow-sm flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
              Checked in at {registration.checkedInAt ? new Date(registration.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'door'}
            </div>
          )}

          <div className={`p-4 bg-white rounded-xl ${checkedIn ? 'opacity-30 grayscale mt-8' : ''}`}>
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR Code Ticket" className="w-64 h-64 object-contain mx-auto" />
            ) : (
              <div className="w-64 h-64 mx-auto bg-slate-100 flex items-center justify-center text-slate-400 text-sm rounded-lg">
                Generating QR Code...
              </div>
            )}
          </div>
          
          <div className="mt-8 mb-6 flex items-center justify-center space-x-2 text-sm font-medium text-slate-700">
            {checkedIn ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                <span className="text-slate-500">Pass Used</span>
              </>
            ) : (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                <span>Registered</span>
              </>
            )}
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-row gap-3 w-full">
            <button
              onClick={handleDownloadTicket}
              disabled={!qrDataUrl}
              className="flex-1 inline-flex justify-center items-center px-4 py-3 shadow-sm text-sm font-semibold rounded-xl text-gray-800 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <svg className="w-4 h-4 mr-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Pass
            </button>
            
            <button
              onClick={handleAddToCalendar}
              disabled={!registration?.eventId}
              className="flex-1 inline-flex justify-center items-center px-4 py-3 shadow-sm text-sm font-semibold rounded-xl text-gray-800 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <svg className="w-4 h-4 mr-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Add to Calendar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
