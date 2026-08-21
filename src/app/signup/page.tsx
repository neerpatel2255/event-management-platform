'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Zap, ArrowRight, User, KeyRound, Mail, Sparkles, Building2, CheckCircle2, QrCode } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  
  // Step Management
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'attendee' | 'organizer'>('attendee');
  const [organizerCode, setOrganizerCode] = useState('');
  const [otp, setOtp] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role, organizerCode: role === 'organizer' ? organizerCode : undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }

      toast.success('Verification code sent to your email!');
      setStep(2);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          organizerCode: role === 'organizer' ? organizerCode : undefined,
          otp,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Signup failed');
      }

      toast.success('Account created successfully!');
      
      // Force a hard navigation to refresh the session state in the layout
      window.location.href = role === 'organizer' ? '/organizer/dashboard' : '/attendee/events';
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      
      {/* 
        ========================================================================
        LEFT PANEL (BRANDING / DEVELOPER VIBE)
        Hidden on mobile, takes 50% width on large screens
        ========================================================================
      */}
      <div className="hidden lg:flex w-1/2 bg-slate-50 border-r border-slate-200 flex-col justify-between relative overflow-hidden p-12 xl:p-16">
        {/* Subtle Background Grid & Gradients */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent via-white/40 to-slate-50" />
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />

        {/* Top Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/20 ring-1 ring-indigo-500/50 group-hover:scale-105 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
              EventPass
            </span>
          </Link>
        </div>

        {/* Middle Content */}
        <div className="relative z-10 max-w-lg mt-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-indigo-600 shadow-sm mb-6">
            <Sparkles className="w-4 h-4" />
            <span>Infrastructure for modern events</span>
          </div>
          
          <h1 className="text-4xl xl:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
            Build the ultimate event experience.
          </h1>
          <p className="mt-6 text-slate-600 text-lg leading-relaxed">
            Join thousands of developers and organizers who trust EventPass for sub-second atomic check-ins, offline redundancy, and live telemetry.
          </p>

          {/* Premium Developer Mockup Terminal */}
          <div className="mt-10 p-1 rounded-2xl bg-gradient-to-b from-slate-200 to-slate-100 shadow-sm">
            <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-inner">
              <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-medium text-slate-400 font-mono tracking-wider uppercase">core_telemetry.log</span>
              </div>
              <div className="font-mono text-sm text-slate-600 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> API Latency</span>
                  <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">12ms</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Concurrency</span>
                  <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">ATOMIC</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Sync State</span>
                  <span className="text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded">WEBSOCKET</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="relative z-10 flex items-center justify-between mt-12">
          <p className="text-sm text-slate-500 font-medium">© {new Date().getFullYear()} EventPass Inc.</p>
          <div className="flex items-center gap-2 text-slate-400">
            <QrCode className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 
        ========================================================================
        RIGHT PANEL (THE FORM)
        Takes 100% width on mobile, 50% on large screens, utilizing blank space
        ========================================================================
      */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 xl:p-24 relative">
        
        {/* Mobile Logo (visible only on mobile) */}
        <div className="absolute top-8 left-8 lg:hidden flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <Zap className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold text-slate-900">EventPass</span>
        </div>

        <div className="w-full max-w-md mt-12 lg:mt-0">
          
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {step === 1 ? 'Create an account' : 'Verify your email'}
            </h2>
            <p className="mt-3 text-slate-500">
              {step === 1 ? (
                <>
                  Already have an account?{' '}
                  <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors">
                    Sign in instead
                  </Link>
                </>
              ) : (
                `We sent a secure 6-digit code to ${email}`
              )}
            </p>
          </div>

          {step === 1 ? (
            <form className="space-y-6" onSubmit={handleSendOtp}>
              
              {/* Custom Radio Cards for Role Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-semibold text-slate-700">How will you use EventPass?</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={() => setRole('attendee')}
                    className={`relative p-4 rounded-xl border text-left transition-all ${
                      role === 'attendee' 
                        ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600 shadow-sm' 
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <User className={`w-5 h-5 ${role === 'attendee' ? 'text-indigo-600' : 'text-slate-400'}`} />
                      {role === 'attendee' && <div className="w-2 h-2 rounded-full bg-indigo-600" />}
                    </div>
                    <div className="font-semibold text-sm text-slate-900">Attendee</div>
                    <div className="text-xs text-slate-500 mt-0.5">Register for events</div>
                  </button>

                  <button 
                    type="button"
                    onClick={() => setRole('organizer')}
                    className={`relative p-4 rounded-xl border text-left transition-all ${
                      role === 'organizer' 
                        ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600 shadow-sm' 
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Building2 className={`w-5 h-5 ${role === 'organizer' ? 'text-indigo-600' : 'text-slate-400'}`} />
                      {role === 'organizer' && <div className="w-2 h-2 rounded-full bg-indigo-600" />}
                    </div>
                    <div className="font-semibold text-sm text-slate-900">Organizer</div>
                    <div className="text-xs text-slate-500 mt-0.5">Host and manage</div>
                  </button>
                </div>
              </div>

              {/* Conditional Organizer Code */}
              <div 
                className={`transition-all duration-300 overflow-hidden ${role === 'organizer' ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0 hidden'}`}
              >
                <label className="block text-sm font-semibold text-slate-700">Invite Code</label>
                <div className="mt-2 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required={role === 'organizer'}
                    value={organizerCode}
                    onChange={(e) => setOrganizerCode(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all sm:text-sm"
                    placeholder="Enter organizer secret"
                  />
                </div>
              </div>

              {/* Input Group */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Full Name</label>
                  <div className="mt-2 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all sm:text-sm"
                      placeholder="Jane Doe"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700">Email Address</label>
                  <div className="mt-2 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all sm:text-sm"
                      placeholder="jane@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700">Password</label>
                  <div className="mt-2 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <KeyRound className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all sm:text-sm"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-indigo-600 shadow-sm active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Continue to Verification
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-8" onSubmit={handleVerifyAndSignup}>
              
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider">
                  Authentication Code
                </label>
                <div className="mt-4 flex justify-center">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="appearance-none block w-full max-w-[280px] text-center text-4xl font-bold tracking-[0.25em] px-4 py-4 bg-white border border-slate-300 rounded-xl shadow-sm text-slate-900 placeholder-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                    placeholder="000000"
                  />
                </div>
                <p className="mt-4 text-xs font-medium text-slate-500">
                  Check your inbox for the 6-digit code. Valid for 5 minutes.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Create Account
                      <Sparkles className="w-4 h-4" />
                    </>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Back to Details
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
