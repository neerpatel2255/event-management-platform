'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function CheckoutPage({ params }: { params: { id: string } }) {
  const { user, isLoading } = useSession();
  const router = useRouter();

  const [registration, setRegistration] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  // Fake CC state
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/26');
  const [cvc, setCvc] = useState('123');
  
  // Live countdown
  const [timeRemaining, setTimeRemaining] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      if (!user || user.role !== 'attendee') {
        router.push('/login');
      } else {
        fetchRegistration();
      }
    }
  }, [user, isLoading]);

  const fetchRegistration = async () => {
    try {
      const res = await fetch(`/api/registrations`);
      const data = await res.json();
      if (res.ok) {
        // Find the specific registration by ID
        const reg = data.registrations.find((r: any) => r._id === params.id);
        if (reg) {
          if (reg.paymentStatus === 'paid') {
            toast.success('Already paid!');
            router.push(`/attendee/events/${reg.eventId._id}/qr`);
            return;
          }
          setRegistration(reg);
          updateTimeRemaining(reg.expiresAt);
        } else {
          setError('Registration not found or expired.');
        }
      } else {
        setError('Failed to load registration');
      }
    } catch (error) {
      console.error(error);
      setError('An error occurred');
    } finally {
      setLoadingData(false);
    }
  };

  const updateTimeRemaining = (expiresAt: string) => {
    if (!expiresAt) return;
    const remaining = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
    setTimeRemaining(remaining);
  };

  useEffect(() => {
    if (registration && registration.expiresAt && timeRemaining > 0) {
      const interval = setInterval(() => {
        updateTimeRemaining(registration.expiresAt);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [registration, timeRemaining]);

  const handleSimulatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    
    // Simulate ~1.5s processing delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    try {
      const res = await fetch(`/api/registrations/${params.id}/mock-pay`, {
        method: 'POST',
      });
      const data = await res.json();
      
      if (res.ok) {
        toast.success('Payment successful!');
        router.push(`/attendee/events/${registration.eventId._id}/qr`);
      } else {
        toast.error(data.error || 'Payment failed');
      }
    } catch (error) {
      toast.error('Network error during payment');
    } finally {
      setProcessing(false);
    }
  };

  if (isLoading || loadingData) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">Loading checkout...</div>;
  }

  if (error || !registration) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 text-center max-w-sm w-full">
          <p className="text-red-600 mb-4">{error}</p>
          <Link href="/attendee/events" className="text-indigo-600 font-medium hover:underline">
            &larr; Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const isExpired = timeRemaining <= 0 || registration.status === 'cancelled';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        
        {/* Banner */}
        <div className="bg-amber-50 text-amber-800 p-3 rounded-t-xl text-sm font-medium border border-amber-200 border-b-0 flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
             <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          ⚠ Demo Mode — payments are simulated, no real charge occurs
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-b-xl border border-slate-200 shadow-sm p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Complete your registration</h1>
            
            <div className="mb-8">
              <p className="text-slate-600 mb-3">{registration.eventId.name}</p>
              <div className="inline-block bg-slate-100 text-slate-900 font-bold text-xl px-4 py-2 rounded-lg">
                Total: {registration.eventId.price > 0 ? `${registration.eventId.price} ${registration.eventId.currency}` : 'Free'}
              </div>
              
              {!isExpired && (
                <p className="text-sm text-red-600 font-medium mt-4">
                  Time remaining: {minutes}:{seconds.toString().padStart(2, '0')}
                </p>
              )}
            </div>
          </div>

          {isExpired ? (
            <div className="text-center py-6 border-t border-slate-100">
              <div className="text-amber-600 mb-4 flex justify-center">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">⚠ This reservation expired.</h3>
              <p className="text-slate-500 mb-6 text-sm">Your reservation window has closed. Please try registering again to secure a spot.</p>
              <Link 
                href={`/attendee/events/${registration.eventId._id}`} 
                className="inline-flex w-full justify-center py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors"
              >
                Try registering again →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSimulatePayment} className="space-y-5 border-t border-slate-100 pt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={e => setCardNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm font-mono"
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Expiry Date</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={e => setExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm font-mono"
                    placeholder="MM/YY"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">CVC</label>
                  <input
                    type="text"
                    value={cvc}
                    onChange={e => setCvc(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/50 focus:border-indigo-600 transition-all sm:text-sm font-mono"
                    placeholder="123"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full mt-4 flex items-center justify-center py-3 px-4 rounded-lg text-white font-medium bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition-colors disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing payment...
                  </>
                ) : (
                  'Simulate Payment →'
                )}
              </button>
              
              <div className="text-center mt-3">
                <Link href={`/attendee/events/${registration.eventId._id}`} className="text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors">
                  Cancel and return to event
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
