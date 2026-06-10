'use client';
import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function AuthCallbackPage() {
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace('/dashboard');
      } else {
        router.replace('/auth');
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 bg-accent-blue rounded-lg flex items-center justify-center animate-pulse">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.9"/>
            <rect x="9" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.5"/>
            <rect x="2" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.5"/>
            <rect x="9" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.9"/>
          </svg>
        </div>
        <p className="text-xs text-text-muted">Confirmando acesso...</p>
      </div>
    </div>
  );
}
