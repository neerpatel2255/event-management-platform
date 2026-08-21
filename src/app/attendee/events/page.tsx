'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { MapPin, Search, Calendar } from 'lucide-react';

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

export default function AttendeeEvents() {
  const { user, isLoading, logout } = useSession();
  const router = useRouter();

  const [events, setEvents] = useState<{
    _id: string;
    name: string;
    date: string;
    location?: string;
    capacity: number;
    registeredCount: number;
  }[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  // Search & Sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('upcoming');

  useEffect(() => {
    if (!isLoading) {
      if (!user || user.role !== 'attendee') {
        router.push('/login');
      } else {
        fetchData();
      }
    }
  }, [user, isLoading, router]);

  const fetchData = async () => {
    try {
      const eventsRes = await fetch('/api/events');
      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData.events || []);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch data');
    } finally {
      setLoadingData(false);
    }
  };

  // handleRegister removed from here, moving to details page
  if (isLoading || loadingData) {
    return null; // Will be handled by loading.tsx
  }



  const filteredEvents = events.filter((event) =>
    event.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedEvents = [...filteredEvents].sort((a, b) => {
    if (sortBy === 'upcoming') {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    } else if (sortBy === 'spots') {
      const spotsA = a.capacity - a.registeredCount;
      const spotsB = b.capacity - b.registeredCount;
      return spotsB - spotsA; // descending
    }
    return 0;
  });

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center justify-between w-full md:w-auto">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">Browse Events</h1>
              <p className="text-slate-500 mt-1">Discover and register for upcoming events.</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Search events by name..."
                className="w-full pl-10 pr-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="w-full sm:w-48">
              <select
                className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all shadow-sm"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="upcoming">Sort by: Upcoming Date</option>
                <option value="spots">Sort by: Spots Remaining</option>
              </select>
            </div>
            
            <div className="hidden md:flex items-center gap-4 ml-2 pl-4 border-l border-slate-200">
              <Link href="/" className="text-indigo-600 hover:text-indigo-800 font-medium text-sm">
                Home
              </Link>
              <button onClick={logout} className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors">
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Events Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {sortedEvents.length === 0 ? (
            <div className="col-span-full text-center py-20 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col items-center">
              <Search className="w-12 h-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-1">No events match your search.</h3>
              <p className="text-slate-500 mb-4">Try adjusting your filters or search terms.</p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-medium hover:bg-indigo-100 transition-colors"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            sortedEvents.map((event) => {
              const spotsLeft = event.capacity - event.registeredCount;
              const percentLeft = (spotsLeft / event.capacity) * 100;
              
              return (
                <Link key={event._id} href={`/attendee/events/${event._id}`} className={`bg-white rounded-xl border border-slate-200 hover:shadow-md transition-shadow overflow-hidden flex flex-col ${spotsLeft === 0 ? 'opacity-75' : ''}`}>
                  <div className={`h-32 flex items-center justify-center flex-shrink-0 bg-gradient-to-br ${getGradient(event._id)}`}>
                    <span className="text-white/30 text-5xl font-black mix-blend-overlay tracking-tighter uppercase">
                      {event.name.substring(0, 2)}
                    </span>
                  </div>
                  
                  <div className="px-5 py-5 flex-grow">
                    <h3 className="text-lg font-bold text-slate-900 truncate">{event.name}</h3>
                    <div className="mt-3 space-y-2 text-sm text-slate-500">
                      <p>
                        {new Date(event.date).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {event.location && (
                        <p className="flex items-center">
                          <MapPin className="w-4 h-4 mr-1.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{event.location}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="mt-auto border-t border-slate-100">
                    {spotsLeft === 0 ? (
                      <div className="bg-rose-50 text-rose-700 px-4 py-3 text-sm font-medium text-center">
                        Seats Full
                      </div>
                    ) : percentLeft <= 20 ? (
                      <div className="bg-amber-50 text-amber-700 px-4 py-3 text-sm font-medium text-center">
                        Only {spotsLeft} Spots Left!
                      </div>
                    ) : (
                      <div className="bg-emerald-50 text-emerald-700 px-4 py-3 text-sm font-medium text-center">
                        {spotsLeft} Spots Available
                      </div>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
