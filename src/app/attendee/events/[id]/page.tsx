'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { MapPin, Calendar, Clock, CreditCard, Users, CheckCircle2 } from 'lucide-react';

const getGradient = (seed: string) => {
  const colors = [
    'from-rose-400 to-orange-300',
    'from-blue-400 to-emerald-400',
    'from-violet-400 to-fuchsia-400',
    'from-cyan-400 to-blue-500',
    'from-amber-300 to-orange-500',
    'from-emerald-400 to-cyan-400',
    'from-indigo-400 to-cyan-400',
    'from-pink-400 to-rose-400'
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export default function AttendeeEventDetails({ params }: { params: { id: string } }) {
  const { user, isLoading, logout } = useSession();
  const router = useRouter();

  const [event, setEvent] = useState<any>(null);
  const [registration, setRegistration] = useState<any>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading) {
      if (!user || user.role !== 'attendee') {
        router.push('/login');
      } else {
        fetchData();
      }
    }
  }, [user, isLoading]);

  const fetchData = async () => {
    try {
      // We can fetch the event details
      const eventRes = await fetch(`/api/events/${params.id}`);
      
      // And we can check if the user is registered by calling the GET registration route
      const regRes = await fetch(`/api/events/${params.id}/register`);
      
      if (eventRes.ok) {
        const eventData = await eventRes.json();
        setEvent(eventData.event);
      } else {
        setError('Failed to load event details.');
      }

      if (regRes.ok) {
        const regData = await regRes.json();
        setRegistration(regData.registration);
        setIsRegistered(true);
      } else {
        setRegistration(null);
        setIsRegistered(false);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleRegister = async () => {
    try {
      setRegistering(true);
      const res = await fetch(`/api/events/${params.id}/register`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        if (data.registration.paymentStatus === 'pending') {
          toast.success('Spot reserved! Please complete payment.');
          router.push(`/attendee/checkout/${data.registration._id}`);
        } else {
          toast.success('Successfully registered!');
          router.push(`/attendee/events/${params.id}/qr`);
        }
      } else {
        toast.error(data.error || 'Registration failed');
      }
    } catch (error) {
      toast.error('An error occurred during registration');
    } finally {
      setRegistering(false);
    }
  };

  if (isLoading || loadingData) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-lg shadow-sm text-center">
          <p className="text-red-600 mb-4">{error || 'Event not found'}</p>
          <Link href="/attendee/events" className="text-indigo-600 font-medium hover:underline">
            &larr; Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const spotsLeft = event.capacity - event.registeredCount;
  const isFull = event.registeredCount >= event.capacity;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Header / Nav */}
        <div className="flex justify-between items-center mb-6">
          <Link href="/attendee/events" className="text-indigo-600 hover:text-indigo-800 font-medium text-sm flex items-center">
            &larr; Back to Events
          </Link>
          <button onClick={logout} className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors">
            Logout
          </button>
        </div>

        {/* Top Banner */}
        <div className={`h-64 rounded-2xl mb-8 flex items-center justify-center border border-slate-200 shadow-sm overflow-hidden bg-gradient-to-br ${getGradient(event._id)}`}>
          <span className="text-white/30 text-8xl font-black mix-blend-overlay tracking-tighter uppercase">
            {event.name.substring(0, 2)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content - Left Side */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <h1 className="text-4xl font-extrabold text-slate-900 mb-2">{event.name}</h1>
              <p className="text-lg text-slate-500 font-medium">
                Hosted by <span className="text-slate-700">{event.organizerId?.name || 'Organizer'}</span>
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">When and Where</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Date & Time</h3>
                    <p className="text-slate-600 mt-1 text-sm">
                      {new Date(event.date).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    <p className="text-slate-600 text-sm">
                      {new Date(event.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Location</h3>
                    <p className="text-slate-600 mt-1 text-sm">
                      {event.location || 'TBA'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4 mb-4">About This Event</h2>
              <div className="prose prose-slate max-w-none text-slate-600 whitespace-pre-wrap">
                {event.description ? event.description : 'No description provided for this event.'}
              </div>
            </div>
          </div>

          {/* Registration Card - Right Side */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm sticky top-8">
              <div className="text-center pb-6 border-b border-slate-100 mb-6">
                <span className="text-3xl font-extrabold text-slate-900">
                  {event.isPaid ? `${event.price} ${event.currency}` : 'Free'}
                </span>
                <p className="text-slate-500 text-sm mt-1">General Admission</p>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center text-slate-600">
                    <Users className="w-4 h-4 mr-2" /> Capacity
                  </span>
                  <span className="font-semibold text-slate-900">{event.capacity} total</span>
                </div>
                
                {/* Smart Capacity Badge */}
                {spotsLeft === 0 ? (
                  <div className="bg-rose-50 text-rose-700 px-4 py-2.5 rounded-lg text-sm font-semibold text-center border border-rose-100">
                    Seats Full
                  </div>
                ) : (spotsLeft / event.capacity) <= 0.2 ? (
                  <div className="bg-amber-50 text-amber-700 px-4 py-2.5 rounded-lg text-sm font-semibold text-center border border-amber-100">
                    Only {spotsLeft} Spots Left!
                  </div>
                ) : (
                  <div className="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-lg text-sm font-semibold text-center border border-emerald-100">
                    {spotsLeft} Spots Available
                  </div>
                )}
              </div>

              {/* Action Button Logic */}
              {isRegistered ? (
                registration?.paymentStatus === 'pending' ? (
                  <div className="space-y-3">
                    <Link 
                      href={`/attendee/checkout/${registration._id}`}
                      className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-colors"
                    >
                      Complete Checkout &rarr;
                    </Link>
                    <p className="text-xs text-center text-amber-600 font-medium">Your spot is reserved. Please pay to confirm.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button 
                      disabled
                      className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-lg text-sm font-bold text-emerald-700 bg-emerald-50 opacity-100 cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-5 h-5 mr-2" /> Registered
                    </button>
                    <Link 
                      href={`/attendee/events/${event._id}/qr`}
                      className="w-full flex justify-center items-center py-2 px-4 border border-slate-200 rounded-lg shadow-sm text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                    >
                      View Ticket
                    </Link>
                  </div>
                )
              ) : isFull ? (
                <button
                  disabled
                  className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-lg text-sm font-bold text-slate-400 bg-slate-100 cursor-not-allowed"
                >
                  Sold Out
                </button>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {registering ? 'Processing...' : 'Register \u2192'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
