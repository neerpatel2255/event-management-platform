'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export interface SessionUser {
  _id: string;
  name: string;
  email: string;
  role: 'organizer' | 'attendee';
  createdAt: string;
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/me');
        
        if (!res.ok) {
          if (res.status === 401) {
            const data = await res.json().catch(() => ({}));
            if (data.code === 'TOKEN_EXPIRED') {
              toast.error('Session expired. Please log in again.');
            }
          }
          throw new Error('Not authenticated');
        }
        
        const data = await res.json();
        if (isMounted) setUser(data.user);
      } catch (error) {
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    checkSession();
    return () => { isMounted = false; };
  }, [router]);


  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  return { user, isLoading, logout };
}
