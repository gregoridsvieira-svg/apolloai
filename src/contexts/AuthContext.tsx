
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const AuthContext = createContext<any>({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  // Clears all stale Supabase auth tokens from localStorage and cookies
  const clearStaleTokens = () => {
    try {
      // Clear localStorage keys that belong to Supabase (both raw and prefixed)
      Object.keys(localStorage).forEach((key) => {
        if (
          key.startsWith('sb-') ||
          key.startsWith('sb_') ||
          key.includes('supabase') ||
          key.includes('auth-token')
        ) {
          localStorage.removeItem(key);
        }
      });
    } catch {}
    try {
      // Clear Supabase-related cookies
      document.cookie.split(';').forEach((c) => {
        const name = c.trim().split('=')[0];
        if (
          name.startsWith('sb-') ||
          name.startsWith('sb_') ||
          name.includes('supabase')
        ) {
          document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=None; Secure`;
        }
      });
    } catch {}
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error || !session) {
        // If there's an error getting the session (e.g. invalid refresh token),
        // clear stale tokens so Supabase doesn't keep retrying with a bad token
        if (error?.message?.toLowerCase().includes('refresh token')) {
          clearStaleTokens();
        }
        setSession(null);
        setUser(null);
      } else {
        setSession(session);
        setUser(session.user ?? null);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
        // Clear any stale tokens to prevent refresh-token-not-found loops
        clearStaleTokens();
        setSession(null);
        setUser(null);
      } else {
        setSession(session);
        setUser(session?.user ?? null);
      }
      setLoading(false);
    });

    // If session-only mode, sign out when tab/browser closes
    const handleUnload = () => {
      if (sessionStorage.getItem('apollo_session_only') === 'true') {
        supabase.auth.signOut();
      }
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  // Email/Password Sign Up
  const signUp = async (email: string, password: string, metadata = {}) => {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: metadata?.fullName || '',
          avatar_url: metadata?.avatarUrl || ''
        },
        emailRedirectTo: `${siteUrl}/auth/callback`
      }
    });
    if (error) throw error;
    return data;
  };

  // Email/Password Sign In
  const signIn = async (email: string, password: string, rememberMe: boolean = true) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    if (error) throw error;

    // Block login if email is not confirmed
    if (data.user && !data.user.email_confirmed_at) {
      await supabase.auth.signOut();
      const err = new Error('EMAIL_NOT_CONFIRMED');
      throw err;
    }

    // Track session-only preference
    if (!rememberMe) {
      sessionStorage.setItem('apollo_session_only', 'true');
    } else {
      sessionStorage.removeItem('apollo_session_only');
    }

    return data;
  };

  // Sign Out
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  // Get Current User
  const getCurrentUser = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  };

  // Check if Email is Verified
  const isEmailVerified = () => {
    return user?.email_confirmed_at !== null;
  };

  // Get User Profile from Database
  const getUserProfile = async () => {
    if (!user) return null;
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    if (error) throw error;
    return data;
  };

  // Reset Password (send recovery email)
  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    if (error) throw error;
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    getCurrentUser,
    isEmailVerified,
    getUserProfile,
    resetPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
