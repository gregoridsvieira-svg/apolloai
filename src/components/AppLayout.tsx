'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import { LayoutGrid, BarChart3, Sparkles, Bell, Sun, Moon, User } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';


interface AppLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { href: '/games-dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/game-analysis', label: 'Analysis', icon: BarChart3 },
  { href: '/lucky-number-generator', label: 'Generator', icon: Sparkles, highlight: true },
  { href: '/profile', label: 'Profile', icon: User },
];

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { user, loading, signOut } = useAuth();

  // Redirect unauthenticated users to login
  React.useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
      return;
    }
    // Require email confirmation before accessing the app
    if (!loading && user && !user.email_confirmed_at) {
      router.replace('/verify-email');
    }
  }, [user, loading, router]);

  if (loading) {
    const spinnerBg = isDark ? 'hsl(222, 47%, 6%)' : '#f1f5f9';
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: spinnerBg }}
      >
        <span className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  // Block access if email not confirmed
  if (!user.email_confirmed_at) return null;

  const headerBg = isDark
    ? 'linear-gradient(to bottom, hsl(222, 47%, 7%) 0%, hsl(222, 47%, 6%) 100%)'
    : 'linear-gradient(to bottom, #ffffff 0%, #f8fafc 100%)';
  const headerBorder = isDark ? '1px solid hsl(222, 30%, 14%)' : '1px solid #e2e8f0';
  const containerBg = isDark ? 'hsl(222, 47%, 6%)' : '#f1f5f9';
  const tabBg = isDark
    ? 'linear-gradient(to top, hsl(222, 47%, 7%) 0%, hsl(222, 47%, 8%) 100%)'
    : 'linear-gradient(to top, #ffffff 0%, #f8fafc 100%)';
  const tabBorder = isDark ? '1px solid hsl(222, 30%, 16%)' : '1px solid #e2e8f0';
  const btnBg = isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9';
  const btnBorder = isDark ? '1px solid hsl(222, 30%, 20%)' : '1px solid #e2e8f0';

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: containerBg }}>
      {/* Top Header */}
      <header
        className="sticky top-0 z-40 flex items-center justify-between px-4 py-3"
        style={{
          background: headerBg,
          borderBottom: headerBorder,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <Link href="/games-dashboard" className="flex items-center gap-2">
          <AppLogo size={32} />
          <span
            className="font-bold text-lg tracking-tight"
            style={{
              background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Apollo AI
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Live indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
            style={{
              background: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.1)',
              border: isDark ? '1px solid rgba(52, 211, 153, 0.25)' : '1px solid rgba(5, 150, 105, 0.3)',
            }}>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: isDark ? 'hsl(142, 71%, 45%)' : '#059669' }} />
              <span className="relative inline-flex rounded-full h-2 w-2"
                style={{ backgroundColor: isDark ? 'hsl(142, 71%, 45%)' : '#059669' }} />
            </span>
            <span className="text-xs font-medium" style={{ color: isDark ? 'hsl(142, 71%, 55%)' : '#047857' }}>
              Live
            </span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="relative p-2 rounded-xl transition-all duration-150 hover:scale-105 active:scale-95"
            style={{ background: btnBg, border: btnBorder }}
            aria-label="Toggle theme"
          >
            {isDark
              ? <Sun size={18} style={{ color: 'hsl(38, 92%, 55%)' }} />
              : <Moon size={18} style={{ color: '#475569' }} />
            }
          </button>

          <button
            className="relative p-2 rounded-xl transition-all duration-150 hover:scale-105 active:scale-95"
            style={{ background: btnBg, border: btnBorder }}
            aria-label="Notifications"
          >
            <Bell size={18} style={{ color: isDark ? 'hsl(215, 20%, 65%)' : '#475569' }} />
            <span
              className="absolute top-1 right-1 w-2 h-2 rounded-full"
              style={{ backgroundColor: 'hsl(38, 92%, 50%)' }}
            />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 overflow-x-hidden">
        {children}
      </main>

      {/* Bottom Tab Bar */}
      <nav
        className="tab-bottom"
        style={{
          background: tabBg,
          borderTop: tabBorder,
        }}
      >
        <div className="flex items-stretch justify-around px-2 pt-2 pb-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href);
            const Icon = item.icon;

            if (item.highlight) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center gap-1 flex-1 py-1 px-3 rounded-xl transition-all duration-200 active:scale-95"
                  style={{
                    background: isActive
                      ? 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 38%))'
                      : 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(245,158,11,0.08))',
                    border: isActive
                      ? '1px solid rgba(245,158,11,0.5)'
                      : '1px solid rgba(245,158,11,0.2)',
                    boxShadow: isActive ? '0 0 16px rgba(245,158,11,0.25)' : 'none',
                  }}
                >
                  <Icon
                    size={20}
                    style={{ color: isActive ? '#ffffff' : 'hsl(38, 92%, 60%)' }}
                  />
                  <span
                    className="text-xs font-semibold"
                    style={{ color: isActive ? '#ffffff' : 'hsl(38, 92%, 60%)' }}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-1 flex-1 py-1 px-3 rounded-xl transition-all duration-200 active:scale-95"
                style={{
                  background: isActive
                    ? isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(37, 99, 235, 0.08)'
                    : 'transparent',
                  border: isActive
                    ? isDark ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid rgba(37, 99, 235, 0.25)'
                    : '1px solid transparent',
                }}
              >
                <Icon
                  size={20}
                  style={{
                    color: isActive
                      ? isDark ? 'hsl(217, 91%, 65%)' : '#2563eb'
                      : isDark ? 'hsl(215, 20%, 50%)' : '#64748b',
                  }}
                />
                <span
                  className="text-xs font-medium"
                  style={{
                    color: isActive
                      ? isDark ? 'hsl(217, 91%, 75%)' : '#2563eb'
                      : isDark ? 'hsl(215, 20%, 50%)' : '#64748b',
                  }}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}