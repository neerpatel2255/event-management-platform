'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from '@/hooks/useSession';
import Link from 'next/link';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

interface Attendee {
  _id: string;
  name: string;
  email: string;
}

interface Registration {
  _id: string;
  attendeeId: Attendee;
  qrToken: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  createdAt: string;
  _justCheckedIn?: boolean;
}

interface EventData {
  _id: string;
  name: string;
  date: string;
  time: string;
  capacity: number;
  registeredCount: number;
}

export default function EventDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;
  const { user, isLoading } = useSession();

  const [event, setEvent] = useState<EventData | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [flashStats, setFlashStats] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'organizer')) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || user.role !== 'organizer') return;

    const fetchEventDetails = async () => {
      try {
        const res = await fetch(`/api/events/${eventId}`);
        const data = await res.json();
        
        if (res.ok) {
          setEvent(data.event);
          setRegistrations(data.registrations);
        } else {
          setError(data.error || 'Failed to fetch event details');
        }
      } catch (err) {
        setError('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId, user]);

  useEffect(() => {
    if (!eventId || !user) return;

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
    const socket = io(socketUrl);

    socket.on('connect', () => {
      console.log('Connected to socket server');
      socket.emit('join-event', eventId);
    });

    socket.on('checkin', (data: { registrationId: string, attendeeName: string, checkedInAt: string }) => {
      // Trigger flash effect
      setFlashStats(true);
      setTimeout(() => setFlashStats(false), 1000);

      setRegistrations(prev => {
        const next = [...prev];
        const index = next.findIndex(r => r._id === data.registrationId);
        
        if (index !== -1) {
          if (next[index].checkedIn) return next;
          
          next[index] = {
            ...next[index],
            checkedIn: true,
            checkedInAt: data.checkedInAt,
            _justCheckedIn: true
          };
          
          const checkedInReg = next.splice(index, 1)[0];
          next.unshift(checkedInReg);
        }
        return next;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [eventId, user]);

  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    setAiAnswer('');
    setAiError('');

    try {
      const res = await fetch(`/api/events/${eventId}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuestion })
      });
      const data = await res.json();
      if (res.ok) {
        setAiAnswer(data.answer);
      } else {
        setAiError(data.error || 'Failed to get answer');
      }
    } catch (err) {
      setAiError('Network error while contacting AI');
    } finally {
      setAiLoading(false);
    }
  };

  const handleManualCheckIn = async (reg: Registration) => {
    try {
      const res = await fetch(`/api/registrations/${reg._id}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrToken: reg.qrToken, station: 'Organizer-Manual' })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Checked in ${reg.attendeeId?.name || 'attendee'}`);
        // Locally update the list to reflect immediate manual checkin
        setFlashStats(true);
        setTimeout(() => setFlashStats(false), 1000);
        
        setRegistrations(prev => {
          const next = [...prev];
          const index = next.findIndex(r => r._id === reg._id);
          if (index !== -1) {
            next[index] = { ...next[index], checkedIn: true, checkedInAt: new Date().toISOString(), _justCheckedIn: true };
            const checkedInReg = next.splice(index, 1)[0];
            next.unshift(checkedInReg);
          }
          return next;
        });
      } else {
        toast.error(data.error || 'Check-in failed');
      }
    } catch (err) {
      toast.error('Network error during check-in');
    }
  };

  const filteredRegistrations = registrations.filter(reg => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const name = reg.attendeeId?.name?.toLowerCase() || '';
      const email = reg.attendeeId?.email?.toLowerCase() || '';
      if (!name.includes(query) && !email.includes(query)) return false;
    }
    return true;
  });

  if (isLoading || loading) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-medium text-slate-500">Loading dashboard...</div>;
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center justify-center">
        <div className="bg-white border border-slate-200 p-8 rounded-2xl shadow-sm max-w-md w-full text-center">
          <p className="font-semibold text-rose-600 mb-4">{error || 'Event not found'}</p>
          <Link href="/organizer/dashboard" className="text-indigo-600 hover:text-indigo-800 font-medium">
            &larr; Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const checkedInCount = registrations.filter(r => r.checkedIn).length;
  const spotsLeft = event.capacity - event.registeredCount;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Header & Live Status */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <Link href="/organizer/dashboard" className="text-sm font-medium text-indigo-600 hover:text-indigo-500 mb-2 inline-block">
              &larr; Back to Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold text-slate-900">{event.name}</h1>
              <div className="flex items-center text-sm font-semibold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
                Live now
              </div>
            </div>
          </div>
        </div>

        {/* Live Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className={`bg-white p-6 rounded-2xl shadow-sm border ${flashStats ? 'border-indigo-300 bg-indigo-50 transition-colors duration-300' : 'border-slate-200 transition-colors duration-1000'}`}>
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Checked In</h3>
            <p className="text-4xl font-extrabold text-slate-900 mt-2">{checkedInCount}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Registered</h3>
            <p className="text-4xl font-extrabold text-slate-900 mt-2">{event.registeredCount}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Spots Left</h3>
            <p className="text-4xl font-extrabold text-slate-900 mt-2">{spotsLeft}</p>
          </div>
        </div>

        {/* Actions & AI Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          
          {/* Actions Row */}
          <div className="lg:col-span-1 flex flex-col gap-3 justify-center">
            <Link 
              href={`/organizer/events/${event._id}/scan`}
              className="w-full flex items-center justify-center px-5 py-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all active:scale-[0.98]"
            >
              <span className="text-lg mr-2">📷</span> Scan QR Codes
            </Link>
            <div className="flex gap-3">
              <button 
                onClick={() => searchInputRef.current?.focus()}
                className="flex-1 flex items-center justify-center px-4 py-3 border border-slate-200 rounded-xl shadow-sm text-sm font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
              >
                <span className="mr-2">👤</span> Manual Check-In
              </button>
              <a 
                href={`/api/events/${event._id}/export.csv`}
                className="flex-1 flex items-center justify-center px-4 py-3 border border-slate-200 rounded-xl shadow-sm text-sm font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
              >
                <span className="mr-2">⬇</span> Export CSV
              </a>
            </div>
          </div>

          {/* AI Box */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col justify-center relative overflow-hidden">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center mr-3 text-indigo-600 font-bold text-lg">AI</div>
              <h3 className="text-lg font-bold text-slate-900">Ask Event Assistant</h3>
            </div>
            
            <form onSubmit={handleAskAI} className="relative">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="e.g. What is our peak check-in time so far?"
                className="w-full rounded-xl border-slate-300 border py-3 pl-4 pr-24 text-slate-900 bg-slate-50 placeholder-slate-400 focus:ring-indigo-500 focus:border-indigo-500 shadow-inner sm:text-sm"
                disabled={aiLoading}
              />
              <button
                type="submit"
                disabled={aiLoading || !aiQuestion.trim()}
                className="absolute right-2 top-2 bottom-2 px-4 rounded-lg text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                Ask
              </button>
            </form>

            {aiLoading && (
              <div className="mt-4 flex items-center space-x-1 text-slate-500 p-2">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            )}
            
            {aiError && <div className="mt-4 text-sm text-rose-600 font-medium">{aiError}</div>}
            
            {aiAnswer && !aiLoading && (
              <div className="mt-4 bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 text-sm text-slate-800 whitespace-pre-wrap animate-in fade-in slide-in-from-top-2">
                {aiAnswer}
              </div>
            )}
          </div>
        </div>

        {/* The Attendee Roster */}
        <div className="bg-white shadow-sm border border-slate-200 rounded-2xl overflow-hidden">
          {/* Table Header / Search */}
          <div className="px-6 py-5 border-b border-slate-200 bg-white flex flex-col sm:flex-row justify-between items-center gap-4">
            <h3 className="text-xl font-bold text-slate-900">Attendee Roster</h3>
            <div className="w-full sm:w-72">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Check-in Time
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg._id} className={`hover:bg-slate-50 transition-colors ${reg._justCheckedIn ? 'bg-emerald-50/50' : ''}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                      {reg.attendeeId?.name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {reg.attendeeId?.email || 'No email'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {reg.checkedIn ? (
                        <div className="flex items-center text-sm font-semibold text-emerald-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2"></span>
                          Checked in
                        </div>
                      ) : (
                        <div className="flex items-center text-sm font-semibold text-slate-600">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 mr-2"></span>
                          Not checked in
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {reg.checkedInAt ? new Date(reg.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {!reg.checkedIn && (
                        <button
                          onClick={() => handleManualCheckIn(reg)}
                          className="text-indigo-600 hover:text-indigo-900 font-bold"
                        >
                          Manual Check-In
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredRegistrations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-medium">
                      No attendees found matching "{searchQuery}"
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
