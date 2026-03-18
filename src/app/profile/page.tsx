'use client';

import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import AppLayout from '@/components/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { createClient } from '@/lib/supabase/client';
import { User, Lock, Bell, Palette, Shield, ChevronRight, Check, Eye, EyeOff, Sun, Moon, LogOut, Mail, Camera, Plus, TrendingUp, Zap, Target, BarChart2, Star, Edit3, Calendar } from 'lucide-react';

type Section = 'main' | 'profile' | 'password' | 'notifications' | 'appearance' | 'stats';

interface UserProfile {
  id: string;
  email?: string;
  full_name?: string;
  avatar_url?: string;
  bio?: string;
  favorite_games?: string[];
  total_generations?: number;
  accuracy_streak?: number;
  favorite_strategy?: string;
}

const AVAILABLE_GAMES = [
  'Powerball', 'Mega Millions', 'Lotto Max', 'Euro Millions',
  'Oz Lotto', 'UK Lotto', 'SuperEnalotto', 'El Gordo',
];

const STRATEGY_OPTIONS = ['Statistical', 'AI-Powered', 'Hot Numbers', 'Cold Numbers', 'Random'];

// Memoized Toggle component
const Toggle = memo(({ value, onChange, isDark }: { value: boolean; onChange: (v: boolean) => void; isDark: boolean }) => (
  <button
    onClick={() => onChange(!value)}
    className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200"
    style={{ backgroundColor: value ? 'hsl(38, 92%, 50%)' : (isDark ? 'hsl(222, 30%, 22%)' : '#cbd5e1') }}
  >
    <span
      className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200"
      style={{ transform: value ? 'translateX(24px)' : 'translateX(4px)' }}
    />
  </button>
));
Toggle.displayName = 'Toggle';

// Memoized PasswordInput component
const PasswordInput = memo(({
  value, onChange, show, onToggle, placeholder, inputBg, inputBorder, textPrimary, textMuted
}: {
  value: string; onChange: (v: string) => void; show: boolean; onToggle: () => void; placeholder: string;
  inputBg: string; inputBorder: string; textPrimary: string; textMuted: string;
}) => (
  <div className="relative">
    <input
      type={show ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-4 py-3 pr-12 rounded-xl text-sm outline-none transition-colors"
      style={{ backgroundColor: inputBg, border: `1px solid ${inputBorder}`, color: textPrimary }}
    />
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
      style={{ color: textMuted }}
    >
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  </div>
));
PasswordInput.displayName = 'PasswordInput';

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<Section>('main');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [email] = useState(user?.email || '');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [favoriteGames, setFavoriteGames] = useState<string[]>([]);
  const [favoriteStrategy, setFavoriteStrategy] = useState('Statistical');

  // Auto-calculated stats
  const [totalGenerations, setTotalGenerations] = useState(0);
  const [loginStreak, setLoginStreak] = useState(0);
  const [totalLoginDays, setTotalLoginDays] = useState(0);

  // Password fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Notification prefs
  const [notifDrawResults, setNotifDrawResults] = useState(true);
  const [notifJackpotAlerts, setNotifJackpotAlerts] = useState(true);
  const [notifWeeklyDigest, setNotifWeeklyDigest] = useState(false);

  const cardBg = isDark ? 'hsl(222, 47%, 9%)' : '#ffffff';
  const cardBorder = isDark ? 'hsl(222, 30%, 18%)' : '#e2e8f0';
  const pageBg = isDark ? 'hsl(222, 47%, 6%)' : '#f1f5f9';
  const textPrimary = isDark ? 'hsl(210, 40%, 95%)' : '#0f172a';
  const textMuted = isDark ? 'hsl(215, 20%, 55%)' : '#475569';
  const inputBg = isDark ? 'hsl(222, 30%, 14%)' : '#f8fafc';
  const inputBorder = isDark ? 'hsl(222, 30%, 22%)' : '#cbd5e1';

  useEffect(() => {
    if (user) {
      loadProfile();
      recordLoginAndFetchStats();
    }
  }, [user]);

  const recordLoginAndFetchStats = useCallback(async () => {
    if (!user) return;
    try {
      // Record today's login
      await supabase.rpc('record_user_login', { p_user_id: user.id });

      // Fetch login streak
      const { data: streakData } = await supabase.rpc('get_login_streak', { p_user_id: user.id });
      if (streakData !== null) setLoginStreak(streakData as number);

      // Fetch total unique login days
      const { count } = await supabase
        .from('login_history')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);
      if (count !== null) setTotalLoginDays(count);
    } catch (e) {
      console.error('Login tracking error:', e);
    }
  }, [user, supabase]);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    setLoadingProfile(true);
    try {
      const { data, error: fetchError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Error loading profile:', fetchError);
      }

      if (data) {
        setProfile(data);
        setDisplayName(data.full_name || user?.user_metadata?.full_name || '');
        setBio(data.bio || '');
        setAvatarUrl(data.avatar_url || '');
        setFavoriteGames(data.favorite_games || []);
        setFavoriteStrategy(data.favorite_strategy || 'Statistical');
        setTotalGenerations(data.total_generations || 0);
      } else {
        setDisplayName(user?.user_metadata?.full_name || '');
      }
    } catch (e) {
      console.error('Profile load error:', e);
    } finally {
      setLoadingProfile(false);
    }
  }, [user, supabase]);

  const showFeedback = useCallback((msg: string, isError = false) => {
    if (isError) setError(msg);
    else setSuccess(msg);
    setTimeout(() => { setSuccess(''); setError(''); }, 3000);
  }, []);

  const upsertProfile = useCallback(async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const { error: upsertError } = await supabase
      .from('user_profiles')
      .upsert({ id: user.id, email: user.email, ...updates }, { onConflict: 'id' });
    if (upsertError) throw upsertError;
  }, [user, supabase]);

  const handleSaveProfile = useCallback(async () => {
    setSaving(true);
    try {
      await supabase.auth.updateUser({ data: { full_name: displayName } });
      await upsertProfile({
        full_name: displayName,
        bio,
        favorite_games: favoriteGames,
        favorite_strategy: favoriteStrategy,
      });
      showFeedback('Profile updated successfully!');
    } catch (e: any) {
      showFeedback(e.message || 'Failed to update profile', true);
    } finally {
      setSaving(false);
    }
  }, [displayName, bio, favoriteGames, favoriteStrategy, upsertProfile, showFeedback, supabase]);

  const handleAvatarUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 5 * 1024 * 1024) {
      showFeedback('Image must be under 5MB', true);
      return;
    }

    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/avatar.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const newUrl = urlData.publicUrl + `?t=${Date.now()}`;
      setAvatarUrl(newUrl);
      await upsertProfile({ avatar_url: newUrl });
      await supabase.auth.updateUser({ data: { avatar_url: newUrl } });
      showFeedback('Profile picture updated!');
    } catch (e: any) {
      showFeedback(e.message || 'Failed to upload image', true);
    } finally {
      setUploadingAvatar(false);
    }
  }, [user, supabase, upsertProfile, showFeedback]);

  const handleChangePassword = useCallback(async () => {
    if (!newPassword || newPassword.length < 6) {
      showFeedback('Password must be at least 6 characters', true);
      return;
    }
    if (newPassword !== confirmPassword) {
      showFeedback('Passwords do not match', true);
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      showFeedback('Password changed successfully!');
    } catch (e: any) {
      showFeedback(e.message || 'Failed to change password', true);
    } finally {
      setSaving(false);
    }
  }, [newPassword, confirmPassword, supabase, showFeedback]);

  const toggleFavoriteGame = useCallback((game: string) => {
    setFavoriteGames((prev) =>
      prev.includes(game) ? prev.filter((g) => g !== game) : [...prev, game]
    );
  }, []);

  const avatarLetter = (displayName || email || 'U')[0].toUpperCase();

  const menuItems = [
    { id: 'profile' as Section, icon: User, label: 'Profile & Account', desc: 'Name, bio, avatar, games' },
    { id: 'stats' as Section, icon: BarChart2, label: 'My Statistics', desc: 'Generations, streak, strategy' },
    { id: 'password' as Section, icon: Lock, label: 'Change Password', desc: 'Update your password' },
    { id: 'notifications' as Section, icon: Bell, label: 'Notifications', desc: 'Alerts and updates' },
    { id: 'appearance' as Section, icon: Palette, label: 'Appearance', desc: 'Theme and display' },
  ];

  const sectionTitle: Record<Section, string> = {
    main: 'Profile & Settings',
    profile: 'Profile & Account',
    stats: 'My Statistics',
    password: 'Change Password',
    notifications: 'Notifications',
    appearance: 'Appearance',
  };

  return (
    <AppLayout>
      <div className="min-h-screen pb-6" style={{ backgroundColor: pageBg }}>
        {/* Header */}
        <div
          className="sticky top-0 z-10 px-4 py-4 flex items-center gap-3"
          style={{
            backgroundColor: isDark ? 'hsl(222, 47%, 7%)' : '#ffffff',
            borderBottom: `1px solid ${cardBorder}`,
          }}
        >
          {section !== 'main' && (
            <button
              onClick={() => setSection('main')}
              className="p-2 rounded-xl transition-colors"
              style={{ backgroundColor: isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9', color: textPrimary }}
            >
              <ChevronRight size={18} style={{ transform: 'rotate(180deg)' }} />
            </button>
          )}
          <div>
            <h1 className="text-lg font-bold" style={{ color: textPrimary }}>
              {sectionTitle[section]}
            </h1>
            {section === 'main' && (
              <p className="text-xs" style={{ color: textMuted }}>Manage your account</p>
            )}
          </div>
        </div>

        <div className="px-4 pt-4 space-y-4">
          {/* Feedback */}
          {(success || error) && (
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium"
              style={{
                backgroundColor: success ? 'rgba(52, 211, 153, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                border: `1px solid ${success ? 'rgba(52, 211, 153, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                color: success ? (isDark ? 'hsl(142, 71%, 45%)' : '#047857') : (isDark ? 'hsl(0, 84%, 60%)' : '#dc2626'),
              }}
            >
              {success && <Check size={16} />}
              {success || error}
            </div>
          )}

          {/* MAIN MENU */}
          {section === 'main' && (
            <>
              {/* Avatar Card */}
              <div
                className="rounded-2xl p-5 flex items-center gap-4"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <div className="relative flex-shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile avatar"
                      className="w-16 h-16 rounded-2xl object-cover"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold"
                      style={{
                        background: 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 35%))',
                        color: '#ffffff',
                      }}
                    >
                      {avatarLetter}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base truncate" style={{ color: textPrimary }}>
                    {displayName || 'Apollo User'}
                  </p>
                  <p className="text-sm truncate" style={{ color: textMuted }}>{email}</p>
                  {bio ? (
                    <p className="text-xs mt-1 line-clamp-1" style={{ color: textMuted }}>{bio}</p>
                  ) : (
                    <div
                      className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.1)',
                        color: isDark ? 'hsl(142, 71%, 45%)' : '#047857',
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      Active
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Stats Row */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Generations', value: totalGenerations, icon: Zap, color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' },
                  { label: 'Day Streak', value: loginStreak, icon: TrendingUp, color: isDark ? 'hsl(142, 71%, 45%)' : '#047857' },
                  { label: 'Strategy', value: favoriteStrategy?.split(' ')[0] || 'Stat', icon: Target, color: isDark ? 'hsl(217, 91%, 65%)' : '#1d4ed8' },
                ].map((stat) => {
                  const StatIcon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl p-3 flex flex-col items-center gap-1"
                      style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
                    >
                      <StatIcon size={16} style={{ color: stat.color }} />
                      <p className="text-base font-bold" style={{ color: textPrimary }}>{stat.value}</p>
                      <p className="text-xs" style={{ color: textMuted }}>{stat.label}</p>
                    </div>
                  );
                })}
              </div>

              {/* Menu Items */}
              <div
                className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                {menuItems.map((item, i) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSection(item.id)}
                      className="w-full flex items-center gap-4 px-4 py-4 transition-colors text-left"
                      style={{
                        borderBottom: i < menuItems.length - 1 ? `1px solid ${cardBorder}` : 'none',
                      }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9' }}
                      >
                        <ItemIcon size={18} style={{ color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold" style={{ color: textPrimary }}>{item.label}</p>
                        <p className="text-xs" style={{ color: textMuted }}>{item.desc}</p>
                      </div>
                      <ChevronRight size={16} style={{ color: textMuted }} />
                    </button>
                  );
                })}
              </div>

              {/* Sign Out */}
              <button
                onClick={signOut}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.08)' : 'rgba(220, 38, 38, 0.06)',
                  border: isDark ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(220, 38, 38, 0.25)',
                  color: isDark ? 'hsl(0, 84%, 60%)' : '#dc2626',
                }}
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </>
          )}

          {/* PROFILE SECTION */}
          {section === 'profile' && (
            <div
              className="rounded-2xl p-5 space-y-5"
              style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
            >
              {/* Avatar Upload */}
              <div className="flex flex-col items-center gap-3 pb-5" style={{ borderBottom: `1px solid ${cardBorder}` }}>
                <div className="relative">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile avatar"
                      className="w-24 h-24 rounded-2xl object-cover"
                    />
                  ) : (
                    <div
                      className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-bold"
                      style={{
                        background: 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 35%))',
                        color: '#ffffff',
                      }}
                    >
                      {avatarLetter}
                    </div>
                  )}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl flex items-center justify-center shadow-lg transition-opacity"
                    style={{
                      background: 'linear-gradient(135deg, hsl(38, 92%, 50%), hsl(38, 92%, 42%))',
                      opacity: uploadingAvatar ? 0.7 : 1,
                    }}
                  >
                    {uploadingAvatar ? (
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Camera size={14} style={{ color: '#ffffff' }} />
                    )}
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <p className="text-xs" style={{ color: textMuted }}>
                  {uploadingAvatar ? 'Uploading...' : 'Tap camera to change photo · Max 5MB'}
                </p>
              </div>

              {/* Display Name */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                  style={{ backgroundColor: inputBg, border: `1px solid ${inputBorder}`, color: textPrimary }}
                />
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Bio
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us a bit about yourself..."
                  rows={3}
                  maxLength={200}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none"
                  style={{ backgroundColor: inputBg, border: `1px solid ${inputBorder}`, color: textPrimary }}
                />
                <p className="text-xs text-right" style={{ color: textMuted }}>{bio.length}/200</p>
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Email Address
                </label>
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ backgroundColor: inputBg, border: `1px solid ${inputBorder}` }}
                >
                  <Mail size={16} style={{ color: textMuted }} />
                  <span className="text-sm" style={{ color: textMuted }}>{email}</span>
                  <span
                    className="ml-auto text-xs px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: isDark ? 'rgba(52, 211, 153, 0.12)' : 'rgba(5, 150, 105, 0.1)',
                      color: isDark ? 'hsl(142, 71%, 45%)' : '#047857',
                    }}
                  >
                    Verified
                  </span>
                </div>
              </div>

              {/* Favorite Games */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Favorite Games
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_GAMES.map((game) => {
                    const isSelected = favoriteGames.includes(game);
                    return (
                      <button
                        key={game}
                        onClick={() => toggleFavoriteGame(game)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                        style={{
                          backgroundColor: isSelected
                            ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(217, 119, 6, 0.1)')
                            : (isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9'),
                          border: isSelected
                            ? `1px solid ${isDark ? 'hsl(38, 92%, 50%)' : '#d97706'}`
                            : `1px solid ${cardBorder}`,
                          color: isSelected ? (isDark ? 'hsl(38, 92%, 55%)' : '#b45309') : textMuted,
                        }}
                      >
                        {isSelected ? <Check size={10} /> : <Plus size={10} />}
                        {game}
                      </button>
                    );
                  })}
                </div>
                {favoriteGames.length > 0 && (
                  <p className="text-xs" style={{ color: textMuted }}>
                    {favoriteGames.length} game{favoriteGames.length > 1 ? 's' : ''} selected
                  </p>
                )}
              </div>

              {/* Favorite Strategy */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Preferred Strategy
                </label>
                <div className="flex flex-wrap gap-2">
                  {STRATEGY_OPTIONS.map((strat) => {
                    const isSelected = favoriteStrategy === strat;
                    return (
                      <button
                        key={strat}
                        onClick={() => setFavoriteStrategy(strat)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                        style={{
                          backgroundColor: isSelected
                            ? (isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(29, 78, 216, 0.1)')
                            : (isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9'),
                          border: isSelected
                            ? `1px solid ${isDark ? 'hsl(217, 91%, 65%)' : '#2563eb'}`
                            : `1px solid ${cardBorder}`,
                          color: isSelected ? (isDark ? 'hsl(217, 91%, 65%)' : '#1d4ed8') : textMuted,
                        }}
                      >
                        {strat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="w-full py-3 rounded-xl text-sm font-semibold transition-opacity"
                style={{
                  background: 'linear-gradient(135deg, hsl(38, 92%, 50%), hsl(38, 92%, 42%))',
                  color: '#ffffff',
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          {/* STATISTICS SECTION */}
          {section === 'stats' && (
            <div className="space-y-4">
              {/* Stats Header */}
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 35%))' }}
                  >
                    <BarChart2 size={18} style={{ color: '#ffffff' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: textPrimary }}>Personal Dashboard</p>
                    <p className="text-xs" style={{ color: textMuted }}>Your Apollo AI activity · Auto-tracked</p>
                  </div>
                </div>

                {/* Main Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: 'Total Generations',
                      value: totalGenerations,
                      icon: Zap,
                      color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706',
                      bg: isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(217, 119, 6, 0.08)',
                      desc: 'Number sets generated',
                    },
                    {
                      label: 'Login Streak',
                      value: `${loginStreak} days`,
                      icon: TrendingUp,
                      color: isDark ? 'hsl(142, 71%, 45%)' : '#047857',
                      bg: isDark ? 'rgba(52, 211, 153, 0.1)' : 'rgba(5, 150, 105, 0.08)',
                      desc: 'Consecutive active days',
                    },
                  ].map((stat) => {
                    const StatIcon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="rounded-xl p-4 flex flex-col gap-2"
                        style={{ backgroundColor: stat.bg, border: `1px solid ${cardBorder}` }}
                      >
                        <StatIcon size={20} style={{ color: stat.color }} />
                        <p className="text-2xl font-bold" style={{ color: textPrimary }}>{stat.value}</p>
                        <div>
                          <p className="text-xs font-semibold" style={{ color: textPrimary }}>{stat.label}</p>
                          <p className="text-xs" style={{ color: textMuted }}>{stat.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Total Days Card */}
                <div
                  className="mt-3 flex items-center gap-3 p-4 rounded-xl"
                  style={{
                    backgroundColor: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(29, 78, 216, 0.06)',
                    border: isDark ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(37, 99, 235, 0.2)',
                  }}
                >
                  <Calendar size={20} style={{ color: isDark ? 'hsl(217, 91%, 65%)' : '#2563eb' }} />
                  <div>
                    <p className="text-sm font-bold" style={{ color: textPrimary }}>{totalLoginDays} total days</p>
                    <p className="text-xs" style={{ color: textMuted }}>Unique days you've used Apollo AI</p>
                  </div>
                </div>
              </div>

              {/* Favorite Strategy Card */}
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-bold" style={{ color: textPrimary }}>Favorite Strategy</p>
                  <button
                    onClick={() => setSection('profile')}
                    className="flex items-center gap-1 text-xs"
                    style={{ color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' }}
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                </div>
                <div
                  className="flex items-center gap-3 p-4 rounded-xl"
                  style={{
                    background: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(29, 78, 216, 0.06)',
                    border: isDark ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(37, 99, 235, 0.2)',
                  }}
                >
                  <Target size={24} style={{ color: isDark ? 'hsl(217, 91%, 65%)' : '#2563eb' }} />
                  <div>
                    <p className="text-base font-bold" style={{ color: textPrimary }}>{favoriteStrategy}</p>
                    <p className="text-xs" style={{ color: textMuted }}>Your preferred number generation method</p>
                  </div>
                </div>
              </div>

              {/* Favorite Games Card */}
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-bold" style={{ color: textPrimary }}>Favorite Games</p>
                  <button
                    onClick={() => setSection('profile')}
                    className="flex items-center gap-1 text-xs"
                    style={{ color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' }}
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                </div>
                {favoriteGames.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {favoriteGames.map((game) => (
                      <div
                        key={game}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium"
                        style={{
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(217, 119, 6, 0.1)',
                          border: isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)',
                          color: isDark ? 'hsl(38, 92%, 55%)' : '#b45309',
                        }}
                      >
                        <Star size={10} />
                        {game}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center gap-2 py-6 rounded-xl"
                    style={{ backgroundColor: isDark ? 'hsl(222, 30%, 14%)' : '#f8fafc' }}
                  >
                    <Star size={24} style={{ color: textMuted }} />
                    <p className="text-sm" style={{ color: textMuted }}>No favorite games yet</p>
                    <button
                      onClick={() => setSection('profile')}
                      className="text-xs font-semibold"
                      style={{ color: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' }}
                    >
                      Add games →
                    </button>
                  </div>
                )}
              </div>

              {/* Auto-tracking info */}
              <div
                className="rounded-2xl p-4 flex items-start gap-3"
                style={{
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.06)' : 'rgba(29, 78, 216, 0.04)',
                  border: isDark ? '1px solid rgba(59, 130, 246, 0.15)' : '1px solid rgba(37, 99, 235, 0.15)',
                }}
              >
                <TrendingUp size={16} style={{ color: isDark ? 'hsl(217, 91%, 65%)' : '#2563eb', marginTop: 2, flexShrink: 0 }} />
                <p className="text-xs leading-relaxed" style={{ color: textMuted }}>
                  Statistics are <span className="font-semibold" style={{ color: isDark ? 'hsl(217, 91%, 65%)' : '#2563eb' }}>automatically tracked</span>. Your generation count increments each time you generate numbers, and your login streak updates every day you open the app.
                </p>
              </div>
            </div>
          )}

          {/* PASSWORD SECTION */}
          {section === 'password' && (
            <div
              className="rounded-2xl p-5 space-y-4"
              style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
            >
              <div
                className="flex items-start gap-3 p-3 rounded-xl"
                style={{
                  backgroundColor: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(29, 78, 216, 0.06)',
                  border: isDark ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(37, 99, 235, 0.2)',
                }}
              >
                <Shield size={16} style={{ color: isDark ? 'hsl(217, 91%, 65%)' : '#2563eb', marginTop: 2 }} />
                <p className="text-xs" style={{ color: isDark ? 'hsl(217, 91%, 75%)' : '#1d4ed8' }}>
                  Choose a strong password with at least 6 characters including letters and numbers.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  New Password
                </label>
                <PasswordInput
                  value={newPassword}
                  onChange={setNewPassword}
                  show={showNew}
                  onToggle={() => setShowNew(!showNew)}
                  placeholder="Enter new password"
                  inputBg={inputBg}
                  inputBorder={inputBorder}
                  textPrimary={textPrimary}
                  textMuted={textMuted}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: textMuted }}>
                  Confirm New Password
                </label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  show={showConfirm}
                  onToggle={() => setShowConfirm(!showConfirm)}
                  placeholder="Confirm new password"
                  inputBg={inputBg}
                  inputBorder={inputBorder}
                  textPrimary={textPrimary}
                  textMuted={textMuted}
                />
              </div>

              {newPassword.length > 0 && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-1 flex-1 rounded-full transition-colors"
                        style={{
                          backgroundColor:
                            newPassword.length >= i * 3
                              ? i <= 1 ? (isDark ? 'hsl(0, 84%, 60%)' : '#dc2626') : i <= 2 ? (isDark ? 'hsl(38, 92%, 50%)' : '#d97706') : (isDark ? 'hsl(142, 71%, 45%)' : '#047857')
                              : (isDark ? 'hsl(222, 30%, 22%)' : '#e2e8f0'),
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs" style={{ color: textMuted }}>
                    {newPassword.length < 4 ? 'Weak' : newPassword.length < 8 ? 'Fair' : newPassword.length < 12 ? 'Good' : 'Strong'} password
                  </p>
                </div>
              )}

              <button
                onClick={handleChangePassword}
                disabled={saving}
                className="w-full py-3 rounded-xl text-sm font-semibold transition-opacity"
                style={{
                  background: 'linear-gradient(135deg, hsl(38, 92%, 50%), hsl(38, 92%, 42%))',
                  color: '#ffffff',
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          )}

          {/* NOTIFICATIONS SECTION */}
          {section === 'notifications' && (
            <div
              className="rounded-2xl overflow-hidden"
              style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
            >
              {[
                { label: 'Draw Results', desc: 'Get notified when new results are available', value: notifDrawResults, onChange: setNotifDrawResults },
                { label: 'Jackpot Alerts', desc: 'Alerts when jackpots reach high amounts', value: notifJackpotAlerts, onChange: setNotifJackpotAlerts },
                { label: 'Weekly Digest', desc: 'Weekly summary of lottery statistics', value: notifWeeklyDigest, onChange: setNotifWeeklyDigest },
              ].map((item, i, arr) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-4 py-4"
                  style={{ borderBottom: i < arr.length - 1 ? `1px solid ${cardBorder}` : 'none' }}
                >
                  <div>
                    <p className="text-sm font-semibold" style={{ color: textPrimary }}>{item.label}</p>
                    <p className="text-xs mt-0.5" style={{ color: textMuted }}>{item.desc}</p>
                  </div>
                  <Toggle value={item.value} onChange={item.onChange} isDark={isDark} />
                </div>
              ))}
            </div>
          )}

          {/* APPEARANCE SECTION */}
          {section === 'appearance' && (
            <div className="space-y-4">
              <div
                className="rounded-2xl p-5 space-y-4"
                style={{ backgroundColor: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <p className="text-sm font-semibold" style={{ color: textPrimary }}>Theme</p>
                <div className="grid grid-cols-2 gap-3">
                  {(['dark', 'light'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => { if (theme !== t) toggleTheme(); }}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all"
                      style={{
                        backgroundColor: theme === t
                          ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(217, 119, 6, 0.1)')
                          : (isDark ? 'hsl(222, 30%, 14%)' : '#f1f5f9'),
                        border: theme === t
                          ? `2px solid ${isDark ? 'hsl(38, 92%, 50%)' : '#d97706'}`
                          : `2px solid ${cardBorder}`,
                      }}
                    >
                      {t === 'dark' ? (
                        <Moon size={24} style={{ color: theme === 'dark' ? (isDark ? 'hsl(38, 92%, 50%)' : '#d97706') : textMuted }} />
                      ) : (
                        <Sun size={24} style={{ color: theme === 'light' ? (isDark ? 'hsl(38, 92%, 50%)' : '#d97706') : textMuted }} />
                      )}
                      <span className="text-sm font-medium capitalize" style={{ color: theme === t ? (isDark ? 'hsl(38, 92%, 50%)' : '#d97706') : textMuted }}>
                        {t === 'dark' ? 'Dark Mode' : 'Light Mode'}
                      </span>
                      {theme === t && (
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: isDark ? 'hsl(38, 92%, 50%)' : '#d97706' }}
                        >
                          <Check size={12} style={{ color: '#ffffff' }} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
