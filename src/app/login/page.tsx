'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import AppLogo from '@/components/ui/AppLogo';
import { Eye, EyeOff, Mail, Lock, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { isDark } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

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
    setUnconfirmedEmail('');
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password, rememberMe);
      router.replace('/games-dashboard');
    } catch (err: any) {
      if (err?.message === 'EMAIL_NOT_CONFIRMED') {
        setUnconfirmedEmail(email);
      } else {
        setError(err?.message || 'Login failed. Please check your credentials.');
      }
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
        <h2 className="text-xl font-semibold mb-1" style={{ color: textColor }}>
          Sign in to your account
        </h2>
        <p className="text-sm mb-6" style={{ color: mutedColor }}>
          Access your account to continue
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
                style={{
                  background: inputBg,
                  border: inputBorder,
                  color: textColor,
                }}
                autoComplete="email"
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: labelColor }}>
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: mutedColor }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl text-sm outline-none transition-all"
                style={{
                  background: inputBg,
                  border: inputBorder,
                  color: textColor,
                }}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: mutedColor }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Forgot password */}
          <div className="flex justify-between items-center -mt-2">
            {/* Keep me logged in */}
            <label className="flex items-center gap-2 cursor-pointer select-none group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only"
                />
                <div
                  className="w-4 h-4 rounded flex items-center justify-center transition-all"
                  style={{
                    background: rememberMe ? 'hsl(38, 92%, 45%)' : 'transparent',
                    border: rememberMe
                      ? '1px solid hsl(38, 92%, 45%)'
                      : isDark
                      ? '1px solid hsl(222, 30%, 30%)'
                      : '1px solid #cbd5e1',
                  }}
                >
                  {rememberMe && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-xs font-medium" style={{ color: labelColor }}>
                Keep me logged in
              </span>
            </label>

            <Link
              href="/forgot-password"
              className="text-xs font-medium hover:underline"
              style={{ color: 'hsl(38, 92%, 50%)' }}
            >
              Forgot your password?
            </Link>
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

          {/* Unconfirmed email notice */}
          {unconfirmedEmail && (
            <div
              className="text-xs px-3 py-3 rounded-lg flex flex-col gap-2"
              style={{
                background: isDark ? 'rgba(245,158,11,0.1)' : 'rgba(245,158,11,0.08)',
                border: '1px solid rgba(245,158,11,0.35)',
                color: isDark ? '#fcd34d' : '#92400e',
              }}
            >
              <p className="font-semibold">Email not confirmed</p>
              <p>
                Please check your inbox for <span className="font-semibold">{unconfirmedEmail}</span> and click the confirmation link before signing in.
              </p>
              <p>
                Didn&apos;t receive it?{' '}
                <Link
                  href="/register"
                  className="font-semibold underline"
                  style={{ color: isDark ? '#fbbf24' : '#b45309' }}
                >
                  Re-register
                </Link>{' '}
                or check your spam folder.
              </p>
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
              <>
                <Sparkles size={16} />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Register link */}
        <p className="text-center text-sm mt-5" style={{ color: mutedColor }}>
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="font-semibold hover:underline"
            style={{ color: 'hsl(38, 92%, 50%)' }}
          >
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
