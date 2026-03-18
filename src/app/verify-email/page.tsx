'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import AppLogo from '@/components/ui/AppLogo';
import { Mail, LogOut } from 'lucide-react';

export default function VerifyEmailPage() {
  const { user, signOut } = useAuth();
  const { isDark } = useTheme();

  const bg = isDark ? 'hsl(222, 47%, 6%)' : '#f1f5f9';
  const cardBg = isDark ? 'hsl(222, 47%, 9%)' : '#ffffff';
  const cardBorder = isDark ? '1px solid hsl(222, 30%, 18%)' : '1px solid #e2e8f0';
  const textColor = isDark ? 'hsl(210, 40%, 95%)' : '#1e293b';
  const mutedColor = isDark ? 'hsl(215, 20%, 50%)' : '#64748b';

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {}
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: bg }}
    >
      <div className="flex flex-col items-center gap-3 mb-8">
        <AppLogo size={56} />
        <div className="text-center">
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
          <p className="text-sm mt-1" style={{ color: mutedColor }}>
            Smart Lottery Assistant
          </p>
        </div>
      </div>
      <div
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col items-center text-center gap-5"
        style={{ background: cardBg, border: cardBorder }}
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{
            background: isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
          }}
        >
          <Mail size={28} style={{ color: 'hsl(38, 92%, 50%)' }} />
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-1" style={{ color: textColor }}>
            Confirm your email
          </h2>
          <p className="text-sm" style={{ color: mutedColor }}>
            To access Apollo AI, please confirm your email address.
          </p>
          {user?.email && (
            <p className="text-sm font-semibold mt-2" style={{ color: textColor }}>
              {user?.email}
            </p>
          )}
        </div>

        <div
          className="w-full text-xs px-4 py-3 rounded-xl"
          style={{
            background: isDark ? 'rgba(59,130,246,0.1)' : 'rgba(37,99,235,0.06)',
            border: isDark ? '1px solid rgba(59,130,246,0.25)' : '1px solid rgba(37,99,235,0.2)',
            color: isDark ? 'hsl(217, 91%, 75%)' : '#2563eb',
          }}
        >
          Check your inbox and click the confirmation link we sent you.
        </div>

        <p className="text-xs" style={{ color: mutedColor }}>
          Didn&apos;t receive the email? Check your spam folder or{' '}
          <Link
            href="/register"
            className="font-semibold hover:underline"
            style={{ color: 'hsl(38, 92%, 50%)' }}
          >
            create a new account
          </Link>
          .
        </p>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 text-sm font-medium transition-all hover:opacity-80"
          style={{ color: mutedColor }}
        >
          <LogOut size={15} />
          Sign out and use a different email
        </button>
      </div>
    </div>
  );
}
