'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import AppLogo from '@/components/ui/AppLogo';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const { isDark } = useTheme();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const bg = isDark ? 'hsl(222, 47%, 6%)' : '#f1f5f9';
  const cardBg = isDark ? 'hsl(222, 47%, 9%)' : '#ffffff';
  const cardBorder = isDark ? '1px solid hsl(222, 30%, 18%)' : '1px solid #e2e8f0';
  const inputBg = isDark ? 'hsl(222, 30%, 14%)' : '#f8fafc';
  const inputBorder = isDark ? '1px solid hsl(222, 30%, 22%)' : '1px solid #e2e8f0';
  const labelColor = isDark ? 'hsl(215, 20%, 65%)' : '#475569';
  const textColor = isDark ? 'hsl(210, 40%, 95%)' : '#1e293b';
  const mutedColor = isDark ? 'hsl(215, 20%, 50%)' : '#64748b';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to send email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: bg }}
    >
      {/* Logo */}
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

      {/* Card */}
      <div
        className="w-full max-w-sm rounded-2xl p-6"
        style={{ background: cardBg, border: cardBorder }}
      >
        {sent ? (
          /* Success state */
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{
                background: isDark ? 'rgba(52,211,153,0.12)' : 'rgba(5,150,105,0.1)',
                border: isDark ? '1px solid rgba(52,211,153,0.25)' : '1px solid rgba(5,150,105,0.3)',
              }}
            >
              <CheckCircle size={28} style={{ color: isDark ? 'hsl(142, 71%, 55%)' : '#059669' }} />
            </div>
            <div>
              <h2 className="text-lg font-semibold mb-1" style={{ color: textColor }}>
                Email sent!
              </h2>
              <p className="text-sm" style={{ color: mutedColor }}>
                Check your inbox at{' '}
                <span className="font-medium" style={{ color: textColor }}>
                  {email}
                </span>{' '}
                and follow the instructions to reset your password.
              </p>
            </div>
            <Link
              href="/login"
              className="flex items-center gap-2 text-sm font-medium hover:underline mt-2"
              style={{ color: 'hsl(38, 92%, 50%)' }}
            >
              <ArrowLeft size={14} />
              Back to sign in
            </Link>
          </div>
        ) : (
          /* Form state */
          <>
            <Link
              href="/login"
              className="flex items-center gap-1.5 text-xs font-medium mb-5 hover:underline"
              style={{ color: mutedColor }}
            >
              <ArrowLeft size={14} />
              Back
            </Link>

            <h2 className="text-xl font-semibold mb-1" style={{ color: textColor }}>
              Reset password
            </h2>
            <p className="text-sm mb-6" style={{ color: mutedColor }}>
              Enter your email and we&apos;ll send you a link to reset your password.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: labelColor }}>
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: mutedColor }}
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                    style={{ background: inputBg, border: inputBorder, color: textColor }}
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  className="text-xs px-3 py-2 rounded-lg"
                  style={{
                    background: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    color: isDark ? '#fca5a5' : '#dc2626',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl font-semibold text-sm transition-all duration-150 hover:opacity-90 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 38%))',
                  color: '#ffffff',
                }}
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  'Send reset link'
                )}
              </button>
            </form>

            <p className="text-center text-sm mt-5" style={{ color: mutedColor }}>
              Remember your password?{' '}
              <Link
                href="/login"
                className="font-semibold hover:underline"
                style={{ color: 'hsl(38, 92%, 50%)' }}
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
