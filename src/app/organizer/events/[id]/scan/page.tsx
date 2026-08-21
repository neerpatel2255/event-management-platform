'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { useSession } from '@/hooks/useSession';
import { useOnlineSync } from '@/hooks/useOnlineSync';
import Link from 'next/link';

type ScanResultState = 'scanning' | 'success' | 'error';

export default function ScanPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;
  const { user, isLoading } = useSession();
  const { saveScan } = useOnlineSync();

  const [scanState, setScanState] = useState<ScanResultState>('scanning');
  const [scanMessage, setScanMessage] = useState('');
  const [eventName, setEventName] = useState('Event Scanner');
  const [isOnline, setIsOnline] = useState(true);
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const successTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Monitor online status
  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fetch Event Name
  useEffect(() => {
    fetch(`/api/events/${eventId}`)
      .then(res => res.json())
      .then(data => {
        if (data.event) setEventName(data.event.name);
      })
      .catch(console.error);
  }, [eventId]);

  // Auth protection
  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'organizer')) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (scanState !== 'scanning' || !user || user.role !== 'organizer') return;

    let scanner: Html5QrcodeScanner | null = null;
    let isMounted = true;

    // Delay instantiation to bypass React 18 Strict Mode double-mount race conditions
    // which cause the "AbortError: The fetching process... was aborted" error.
    const initTimeout = setTimeout(() => {
      if (!isMounted) return;

      scanner = new Html5QrcodeScanner(
        'reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
          rememberLastUsedCamera: true,
        },
        false
      );
      scannerRef.current = scanner;

      const onScanSuccess = async (decodedText: string) => {
        if (scanner) scanner.pause();
        
        try {
          const qrData = JSON.parse(decodedText);
          const { registrationId, qrToken } = qrData;

          if (!registrationId || !qrToken) {
            throw new Error('Invalid QR Code format.');
          }

          try {
            const res = await fetch(`/api/registrations/${registrationId}/checkin`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ qrToken }),
            });

            const data = await res.json();

            if (res.ok) {
              setScanMessage(data.message || 'Check-in successful');
              setScanState('success');
              successTimeoutRef.current = setTimeout(() => handleScanNext(), 1500);
            } else {
              setScanMessage(data.error || 'Check-in failed');
              setScanState('error');
            }
          } catch (fetchErr) {
            console.error('Fetch error during check-in:', fetchErr);
            await saveScan(registrationId, qrToken, 'Attendee (Offline)');
            setScanMessage('Saved offline — will sync');
            setScanState('success');
            successTimeoutRef.current = setTimeout(() => handleScanNext(), 1500);
          }
        } catch (err) {
          console.error('QR Parse Error:', err);
          setScanMessage('Invalid QR Code');
          setScanState('error');
        }
      };

      scanner.render(onScanSuccess, () => {});
    }, 150); // 150ms delay is enough for Strict Mode to unmount before running

    return () => {
      isMounted = false;
      clearTimeout(initTimeout);
      if (scanner) {
        scanner.clear().catch(console.error);
      } else if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
        scannerRef.current = null;
      }
    };
  }, [scanState, user, saveScan]);

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  const handleScanNext = () => {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }
    setScanState('scanning');
    setScanMessage('');
  };

  if (isLoading || !user || user.role !== 'organizer') return null;

  return (
    <div className="bg-slate-950 text-slate-300 min-h-screen flex flex-col relative overflow-hidden">
      
      {/* Global CSS overrides using standard style tag to ensure they apply correctly */}
      <style dangerouslySetInnerHTML={{ __html: `
        #reader {
          border: none !important;
          background: transparent !important;
        }
        #reader__dashboard {
          padding: 8px !important;
          background: rgba(15, 23, 42, 0.9) !important;
          border-top: 1px solid #1e293b !important;
          position: absolute !important;
          bottom: 0 !important;
          left: 0 !important;
          width: 100% !important;
          z-index: 20 !important;
        }
        #reader__dashboard_section_csr span {
          display: none !important;
        }
        #reader__dashboard_section_csr button {
          background-color: #4f46e5 !important;
          color: white !important;
          padding: 6px 14px !important;
          border-radius: 6px !important;
          font-weight: 600 !important;
          border: none !important;
          cursor: pointer !important;
        }
        #reader__scan_region {
          position: static !important;
          min-height: auto !important;
        }
        #reader video {
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          z-index: 10 !important;
        }
        #reader img, #qr-canvas {
          display: none !important;
        }
      `}} />

      {/* 1. Top Bar */}
      <div className="absolute top-0 left-0 w-full p-6 flex items-center justify-between z-20 bg-gradient-to-b from-black/80 to-transparent">
        <Link 
          href={`/organizer/events/${eventId}`}
          className="text-white hover:text-indigo-400 font-medium flex items-center bg-black/40 px-4 py-2 rounded-full backdrop-blur-md transition-colors"
        >
          &larr; Exit
        </Link>
        <span className="text-white font-bold truncate absolute left-1/2 -translate-x-1/2 max-w-[50%] text-center">
          {eventName}
        </span>
        <div className="w-20"></div>
      </div>

      {/* 2. The Viewfinder (Center) */}
      <div className="flex-1 flex flex-col items-center justify-center relative w-full max-w-md mx-auto px-4">
        <div className="w-full aspect-square relative bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
          
          {/* HTML5 QR Scanner container */}
          <div id="reader" className="w-full h-full relative"></div>
          
          {/* Targeting Box Overlay */}
          <div className="absolute inset-0 m-auto w-64 h-64 pointer-events-none z-10">
            <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-indigo-500 rounded-tl-lg"></div>
            <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-indigo-500 rounded-tr-lg"></div>
            <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-indigo-500 rounded-bl-lg"></div>
            <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-indigo-500 rounded-br-lg"></div>
          </div>
        </div>
        

      </div>

      {/* 3. Status Strip (Bottom) */}
      <div className="absolute bottom-0 left-0 w-full bg-slate-900/80 backdrop-blur-md border-t border-slate-800 p-5 flex justify-center items-center z-20">
        {isOnline ? (
          <div className="flex items-center text-sm font-semibold text-emerald-400">
            <span className="w-3 h-3 rounded-full bg-emerald-500 mr-2.5 shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
            Online | Synced
          </div>
        ) : (
          <div className="flex items-center text-sm font-semibold text-amber-400">
            <span className="w-3 h-3 rounded-full bg-amber-500 mr-2.5 animate-pulse shadow-[0_0_10px_rgba(245,158,11,0.8)]"></span>
            Offline | Queuing scans...
          </div>
        )}
      </div>

      {/* 4. Success Overlay */}
      {scanState === 'success' && (
        <div className="absolute inset-0 bg-emerald-500 z-50 flex flex-col items-center justify-center animate-in fade-in duration-200">
          <svg className="w-40 h-40 text-white animate-[bounce_0.5s_ease-in-out]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
          <h2 className="text-4xl font-extrabold text-white mt-6">{scanMessage}</h2>
        </div>
      )}

      {/* 5. Error Overlay */}
      {scanState === 'error' && (
        <div className="absolute inset-0 bg-rose-600 z-50 flex flex-col items-center justify-center animate-in fade-in duration-200 p-6 text-center">
          <svg className="w-40 h-40 text-white mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
          </svg>
          <h2 className="text-4xl font-extrabold text-white mb-3">Check-in Failed</h2>
          <p className="text-xl text-rose-100 font-medium mb-12 max-w-sm">{scanMessage}</p>
          
          <button
            onClick={handleScanNext}
            className="w-full max-w-sm py-4 px-6 rounded-xl text-rose-600 bg-white font-extrabold text-lg shadow-xl hover:bg-slate-100 transition-colors focus:outline-none focus:ring-4 focus:ring-white/30"
          >
            Scan Next
          </button>
        </div>
      )}
    </div>
  );
}
