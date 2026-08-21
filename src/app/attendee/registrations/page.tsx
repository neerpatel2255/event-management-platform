'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function MyRegistrations() {
  const { user, isLoading, logout } = useSession();
  const router = useRouter();

  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user || user.role !== 'attendee') {
        router.push('/login');
      } else {
        fetchRegistrations();
      }
    }
  }, [user, isLoading, router]);

  const fetchRegistrations = async () => {
    try {
      setLoadingData(true);
      const res = await fetch('/api/registrations');
      if (res.ok) {
        const data = await res.json();
        setRegistrations(data.registrations || []);
      } else {
        toast.error('Failed to fetch registrations');
      }
    } catch (error) {
      console.error(error);
      toast.error('An error occurred');
    } finally {
      setLoadingData(false);
    }
  };

  if (isLoading || loadingData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-medium text-slate-500">
        Loading registrations...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900">My Registrations</h1>
          <div className="flex items-center gap-6">
            <Link href="/attendee/events" className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">
              &larr; Browse Events
            </Link>
            <button onClick={logout} className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors">
              Logout
            </button>
          </div>
        </div>

        {/* Empty State */}
        {registrations.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 5v2m0 4v2m0 4v2M5 19a2 2 0 002 2h14a2 2 0 002-2v-5a2 2 0 01-2-2c0-1.105.895-2 2-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v5c1.105 0 2 .895 2 2 0 1.105-.895 2-2 2v5z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">You haven't registered for anything yet.</h3>
            <p className="text-slate-500 mb-6">Discover upcoming events and secure your spot today.</p>
            <Link 
              href="/attendee/events" 
              className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
            >
              Browse Events &rarr;
            </Link>
          </div>
        ) : (
          /* Bento List */
          <div className="flex flex-col gap-4">
            {registrations.map((reg) => {
              const event = reg.eventId;
              if (!event) return null;

              const isCheckedIn = reg.checkedIn;
              const isPending = !isCheckedIn && reg.paymentStatus === 'pending';
              const isRegistered = !isCheckedIn && (reg.paymentStatus === 'paid' || reg.paymentStatus === 'not_required');

              return (
                <div key={reg._id} className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center shadow-sm hover:shadow-md transition-shadow">
                  {/* Left Side: Event Details */}
                  <div className="mb-4 sm:mb-0">
                    <h3 className="font-semibold text-lg text-slate-900">{event.name}</h3>
                    <p className="text-slate-500 text-sm mt-1">
                      {new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      {event.time && ` • ${event.time}`}
                    </p>
                    
                    <div className="mt-3 flex items-center">
                      {isRegistered && (
                        <div className="flex items-center text-sm font-medium text-emerald-700">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>
                          Registered — QR ready
                        </div>
                      )}
                      {isCheckedIn && (
                        <div className="flex items-center text-sm font-medium text-slate-700">
                          <span className="w-2 h-2 rounded-full bg-slate-500 mr-2"></span>
                          Checked in at {reg.checkedInAt ? new Date(reg.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'door'}
                        </div>
                      )}
                      {isPending && (
                        <div className="flex items-center text-sm font-medium text-amber-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500 mr-2"></span>
                          Payment pending
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Side: Actions */}
                  <div className="w-full sm:w-auto">
                    {isRegistered && (
                      <Link 
                        href={`/attendee/events/${event._id}/qr`}
                        className="inline-flex w-full sm:w-auto justify-center items-center px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        View QR &rarr;
                      </Link>
                    )}
                    {isCheckedIn && (
                      <Link 
                        href={`/attendee/events/${event._id}`}
                        className="inline-flex w-full sm:w-auto justify-center items-center px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg transition-colors"
                      >
                        View Details &rarr;
                      </Link>
                    )}
                    {isPending && (
                      <Link 
                        href={`/attendee/checkout/${reg._id}`}
                        className="inline-flex w-full sm:w-auto justify-center items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                      >
                        Complete Payment &rarr;
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
