'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import AppLogo from '@/components/ui/AppLogo';
import { Eye, EyeOff, Mail, Lock, User, Sparkles } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { isDark } = useTheme();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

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

    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await signUp(email, password, { fullName });
      setRegisteredEmail(email);
      setVerificationSent(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (verificationSent) {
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
          className="w-full max-w-sm rounded-2xl p-6 flex flex-col items-center text-center gap-4"
          style={{ background: cardBg, border: cardBorder }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: isDark ? 'rgba(245,158,11,0.15)' : 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)' }}
          >
            <Mail size={28} style={{ color: 'hsl(38, 92%, 50%)' }} />
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-1" style={{ color: textColor }}>
              Check your email
            </h2>
            <p className="text-sm" style={{ color: mutedColor }}>
              We sent a confirmation link to
            </p>
            <p className="text-sm font-semibold mt-1" style={{ color: textColor }}>
              {registeredEmail}
            </p>
          </div>

          <div
            className="w-full text-xs px-4 py-3 rounded-xl"
            style={{
              background: isDark ? 'rgba(59,130,246,0.1)' : 'rgba(37,99,235,0.06)',
              border: isDark ? '1px solid rgba(59,130,246,0.25)' : '1px solid rgba(37,99,235,0.2)',
              color: isDark ? 'hsl(217, 91%, 75%)' : '#2563eb',
            }}
          >
            Click the link in the email to activate your account and access Apollo AI.
          </div>

          <p className="text-xs" style={{ color: mutedColor }}>
            Didn&apos;t receive it?{' '}
            <Link
              href="/login"
              className="font-semibold hover:underline"
              style={{ color: 'hsl(38, 92%, 50%)' }}
            >
              Try signing in
            </Link>{' '}
            or check your spam folder.
          </p>
        </div>
      </div>
    );
  }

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
          Create account
        </h2>
        <p className="text-sm mb-6" style={{ color: mutedColor }}>
          Join Apollo AI for free
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Full Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: labelColor }}>
              Full name
            </label>
            <div className="relative">
              <User
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: mutedColor }}
              />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                style={{ background: inputBg, border: inputBorder, color: textColor }}
                autoComplete="name"
              />
            </div>
          </div>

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
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl text-sm outline-none transition-all"
                style={{ background: inputBg, border: inputBorder, color: textColor }}
                autoComplete="new-password"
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

          {/* Confirm Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: labelColor }}>
              Confirm password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: mutedColor }}
              />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat your password"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl text-sm outline-none transition-all"
                style={{ background: inputBg, border: inputBorder, color: textColor }}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: mutedColor }}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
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
              <>
                <Sparkles size={16} />
                Create Account
              </>
            )}
          </button>
        </form>

        {/* Login link */}
        <p className="text-center text-sm mt-5" style={{ color: mutedColor }}>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold hover:underline"
            style={{ color: 'hsl(38, 92%, 50%)' }}
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
