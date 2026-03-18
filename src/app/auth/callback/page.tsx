'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AppLogo from '@/components/ui/AppLogo';
import { CheckCircle, XCircle } from 'lucide-react';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const supabase = createClient();

    const handleCallback = async () => {
      try {
        // Supabase automatically exchanges the code/token from the URL hash/query
        const { data, error } = await supabase?.auth?.getSession();

        if (error) {
          setErrorMessage(error?.message);
          setStatus('error');
          return;
        }

        if (data?.session?.user?.email_confirmed_at) {
          setStatus('success');
          setTimeout(() => {
            router?.replace('/games-dashboard');
          }, 2000);
        } else {
          // Try to exchange the token from URL params (PKCE flow)
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          const queryParams = new URLSearchParams(window.location.search);

          const accessToken = hashParams?.get('access_token') || queryParams?.get('access_token');
          const refreshToken = hashParams?.get('refresh_token') || queryParams?.get('refresh_token');
          const type = hashParams?.get('type') || queryParams?.get('type');

          if (accessToken && refreshToken) {
            const { error: sessionError } = await supabase?.auth?.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });

            if (sessionError) {
              setErrorMessage(sessionError?.message);
              setStatus('error');
              return;
            }

            setStatus('success');
            setTimeout(() => {
              if (type === 'recovery') {
                router?.replace('/reset-password');
              } else {
                router?.replace('/games-dashboard');
              }
            }, 2000);
          } else {
            // Check if session was established via PKCE code exchange
            const { data: refreshedSession } = await supabase?.auth?.getSession();
            if (refreshedSession?.session) {
              setStatus('success');
              setTimeout(() => router?.replace('/games-dashboard'), 2000);
            } else {
              setErrorMessage('Invalid or expired verification link.');
              setStatus('error');
            }
          }
        }
      } catch {
        setErrorMessage('An unexpected error occurred. Please try again.');
        setStatus('error');
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[hsl(222,47%,6%)]">
      <div className="flex flex-col items-center gap-3 mb-8">
        <AppLogo size={56} />
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{
            background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          Apollo AI
        </h1>
      </div>

      <div className="w-full max-w-sm rounded-2xl p-8 flex flex-col items-center text-center gap-5 bg-[hsl(222,47%,9%)] border border-[hsl(222,30%,18%)]">
        {status === 'loading' && (
          <>
            <span className="w-12 h-12 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
            <div>
              <p className="text-base font-semibold text-white">Verifying your email...</p>
              <p className="text-sm text-slate-400 mt-1">Please wait a moment</p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-emerald-500/15 border border-emerald-500/30">
              <CheckCircle size={32} className="text-emerald-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">Email verified!</p>
              <p className="text-sm text-slate-400 mt-1">Redirecting to dashboard...</p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-red-500/15 border border-red-500/30">
              <XCircle size={32} className="text-red-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">Verification failed</p>
              <p className="text-sm text-slate-400 mt-1">{errorMessage}</p>
            </div>
            <a
              href="/login"
              className="w-full py-2.5 rounded-xl font-semibold text-sm text-white text-center transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, hsl(38,92%,45%), hsl(38,92%,38%))' }}
            >
              Back to sign in
            </a>
          </>
        )}
      </div>
    </div>
  );
}
