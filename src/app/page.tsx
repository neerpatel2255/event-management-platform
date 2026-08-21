'use client';

import Link from 'next/link';
import { useSession } from '@/hooks/useSession';

export default function HomePage() {
  const { user, isLoading, logout } = useSession();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* 1. Clean, Accessible Navbar */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              EventPass
            </span>
          </div>

          <nav className="flex items-center gap-4">
            <Link
              href="/attendee/events"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors hidden sm:inline-block px-2"
            >
              Browse Events
            </Link>

            {isLoading ? (
              <div className="h-9 w-24 bg-slate-100 rounded-lg animate-pulse" />
            ) : user ? (
              <div className="flex items-center gap-3">
                <Link
                  href={user.role === 'organizer' ? '/organizer/dashboard' : '/attendee/events'}
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-all"
                >
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-all"
                >
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* 2. Professional Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 flex-1 flex flex-col justify-center gap-12 w-full">
        
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-600 shadow-sm">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Live: Real-Time Sync & Offline Queues</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
            Event Operations with{' '}
            <span className="text-indigo-600">Zero Double-Booking</span>
          </h1>

          <p className="text-lg text-slate-600 leading-relaxed font-normal">
            A resilient event ticketing platform built with atomic concurrency checks,
            indexed offline queueing, and live door telemetry.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/attendee/events"
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-all flex items-center gap-2"
            >
              Explore Events
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
            <Link
              href="/signup"
              className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm shadow-sm transition-all"
            >
              Host as Organizer
            </Link>
          </div>
        </div>

        {/* 3. Tech Specs / Metric Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto w-full">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="text-2xl font-bold text-slate-900">&lt; 200ms</div>
            <div className="text-sm text-slate-500 mt-1 font-medium">Scan Latency</div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="text-2xl font-bold text-slate-900">100%</div>
            <div className="text-sm text-slate-500 mt-1 font-medium">Atomic Booking</div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="text-2xl font-bold text-slate-900">Offline</div>
            <div className="text-sm text-slate-500 mt-1 font-medium">IndexedDB Queue</div>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="text-2xl font-bold text-slate-900">AI</div>
            <div className="text-sm text-slate-500 mt-1 font-medium">Smart Insights</div>
          </div>
        </div>

        {/* 4. Feature Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto w-full pt-4">
          
          {/* Attendee Portal */}
          <div className="rounded-2xl p-8 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-5">
              <div className="h-12 w-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">Attendee Experience</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Claim verified tickets with real-time capacity locks, calendar sync, and a simulated checkout flow.
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-600 pt-2">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>Instant search & spots-remaining filters</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>10-minute cart reservation for paid events</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>Downloadable QR passes & .ics calendar sync</span>
                </li>
              </ul>
            </div>

            <div className="pt-8">
              <Link
                href="/attendee/events"
                className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
              >
                Browse & Register
              </Link>
            </div>
          </div>

          {/* Organizer Portal */}
          <div className="rounded-2xl p-8 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-5">
              <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900">Organizer Command</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Manage check-in stations with high-speed camera scanning, offline buffering, and AI telemetry.
                </p>
              </div>

              <ul className="space-y-3 text-sm text-slate-600 pt-2">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>Camera QR scanner with offline queueing</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>Live WebSocket sync & duplicate scan rejection</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-600 font-bold mt-0.5">✓</span>
                  <span>AI assistant for live arrival predictions</span>
                </li>
              </ul>
            </div>

            <div className="pt-8">
              <Link
                href={user?.role === 'organizer' ? '/organizer/dashboard' : '/login'}
                className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-lg text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* 5. Simple, Honest Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>© {new Date().getFullYear()} EventPass.</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">Next.js App Router</span>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">MongoDB</span>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">WebSockets</span>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600">Tailwind CSS</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
