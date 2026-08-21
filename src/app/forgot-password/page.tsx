'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Zap, ArrowRight, KeyRound, Mail, Sparkles, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send reset code');
      }

      toast.success(data.message || 'Verification code sent to your email!');
      setStep(2);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      toast.success('Password reset successfully! Please sign in.');
      router.push('/login');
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
        <div className="absolute top-[20%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />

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
            <ShieldCheck className="w-4 h-4" />
            <span>Secure account recovery</span>
          </div>
          
          <h1 className="text-4xl xl:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
            Get back to building.
          </h1>
          <p className="mt-6 text-slate-600 text-lg leading-relaxed">
            We use secure, time-limited OTP verification to ensure you can safely regain access to your account without compromising security.
          </p>

          {/* Premium Developer Mockup Terminal */}
          <div className="mt-10 p-1 rounded-2xl bg-gradient-to-b from-slate-200 to-slate-100 shadow-sm">
            <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-inner">
              <div className="flex items-center gap-3 mb-4 border-b border-slate-100 pb-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                  <div className="w-3 h-3 rounded-full bg-slate-200" />
                </div>
                <span className="text-xs font-medium text-slate-400 font-mono tracking-wider uppercase">security_audit.log</span>
              </div>
              <div className="font-mono text-sm text-slate-600 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 2FA Method</span>
                  <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">EMAIL OTP</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Token Expiry</span>
                  <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">300s</span>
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
        Takes 100% width on mobile, 50% on large screens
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
              {step === 1 ? 'Reset Password' : 'Secure Verification'}
            </h2>
            <p className="mt-3 text-slate-500">
              {step === 1 ? (
                <>
                  Remember your password?{' '}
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
            <form className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700" onSubmit={handleSendCode}>
              
              <div className="space-y-4">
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
                      Send Reset Code
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" onSubmit={handleResetPassword}>
              
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center">
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wider">
                  Verification Code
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
                  Valid for 5 minutes. Please do not share this code.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">New Password</label>
                  <div className="mt-2 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <KeyRound className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all sm:text-sm"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6 || newPassword.length < 6}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Confirm New Password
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
                  Use a different email
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
