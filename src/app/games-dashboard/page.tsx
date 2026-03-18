'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/AppLayout';
import GameCard from './components/GameCard';
import JackpotTrendChart from './components/JackpotTrendChart';
import RecentDrawsFeed from './components/RecentDrawsFeed';
import StatsOverviewBar from './components/StatsOverviewBar';
import DisclaimerBanner from './components/DisclaimerBanner';
import { lotteryService, JackpotSnapshot, DrawResult } from '@/lib/services/lotteryService';

// Static game metadata (non-live fields)
const gamesMeta: Record<string, {
  name: string; shortName: string; drawDays: string;
  color: 'red' | 'blue' | 'purple' | 'green' | 'orange';
  bonusLabel?: string; bonusVariant?: 'gold' | 'red' | 'white';
}> = {
  powerball:              { name: 'Powerball',            shortName: 'PB',  drawDays: 'Mon · Wed · Sat', color: 'red',    bonusLabel: 'PB',  bonusVariant: 'red'  },
  'mega-millions':        { name: 'Mega Millions',        shortName: 'MM',  drawDays: 'Tue · Fri',       color: 'blue',   bonusLabel: 'MB',  bonusVariant: 'gold' },
  'millionaire-for-life': { name: 'Millionaire for Life', shortName: 'MFL', drawDays: 'Daily',           color: 'green',  bonusLabel: 'MB',  bonusVariant: 'gold' },
  pick3:                  { name: 'Pick 3',               shortName: 'P3',  drawDays: 'Daily (2x)',      color: 'orange' },
  pick4:                  { name: 'Pick 4',               shortName: 'P4',  drawDays: 'Daily (2x)',      color: 'orange' },
};

// Real draw schedules per game (ET times, days of week: 0=Sun,1=Mon,...,6=Sat)
// NOTE: Cash4Life and Lucky for Life ended Feb 21, 2026 — replaced by Millionaire for Life
const drawSchedules: Record<string, { days: number[]; hour: number; minute: number; drawTimeLabel: string }> = {
  powerball:              { days: [1, 3, 6],          hour: 22, minute: 59, drawTimeLabel: '10:59 PM ET' }, // Mon, Wed, Sat
  'mega-millions':        { days: [2, 5],             hour: 23, minute: 0,  drawTimeLabel: '11:00 PM ET' }, // Tue, Fri
  'millionaire-for-life': { days: [0,1,2,3,4,5,6],   hour: 23, minute: 15, drawTimeLabel: '11:15 PM ET' }, // Daily
  pick3:                  { days: [0,1,2,3,4,5,6],   hour: 19, minute: 30, drawTimeLabel: '7:30 PM ET'  }, // Daily evening
  pick4:                  { days: [0,1,2,3,4,5,6],   hour: 19, minute: 30, drawTimeLabel: '7:30 PM ET'  }, // Daily evening
};

// Jackpot fallback values — used when Supabase has no snapshot yet
const jackpotFallbacks: Record<string, string> = {
  powerball:              '$101M',
  'mega-millions':        '$50M',
  'millionaire-for-life': '$1M/yr',
  pick3:                  '$500',
  pick4:                  '$5,000',
};

/**
 * Compute the next draw date/time in ET timezone.
 * Uses UTC-4 (EDT, March–November) for accurate ET countdown.
 */
function getNextDrawDateTime(gameId: string): { date: string; time: string } {
  const schedule = drawSchedules[gameId];
  if (!schedule) return { date: '', time: '22:00' };

  // Convert current time to ET (EDT = UTC-4 in March)
  const now = new Date();
  const etOffsetMs = -4 * 60 * 60 * 1000; // EDT: UTC-4
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const etNow = new Date(utcMs + etOffsetMs);

  for (let i = 0; i <= 7; i++) {
    const candidate = new Date(etNow);
    candidate.setDate(etNow.getDate() + i);
    candidate.setHours(schedule.hour, schedule.minute, 0, 0);
    if (schedule.days.includes(candidate.getDay()) && candidate.getTime() > etNow.getTime()) {
      const yyyy = candidate.getFullYear();
      const mm = String(candidate.getMonth() + 1).padStart(2, '0');
      const dd = String(candidate.getDate()).padStart(2, '0');
      return {
        date: `${yyyy}-${mm}-${dd}`,
        time: `${String(schedule.hour).padStart(2, '0')}:${String(schedule.minute).padStart(2, '0')}`,
      };
    }
  }
  return { date: '', time: '22:00' };
}

function DashboardSkeleton() {
  return (
    <div className="max-w-screen-2xl mx-auto">
      <div className="px-4 pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="skeleton h-7 w-44 rounded-lg" />
            <div className="skeleton h-4 w-32 rounded-md" />
          </div>
          <div className="skeleton h-14 w-28 rounded-xl" />
        </div>
      </div>
      <div className="px-4 mb-4">
        <div className="grid grid-cols-2 gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="skeleton h-3 w-20 rounded mb-2" />
              <div className="skeleton h-7 w-14 rounded mb-1" />
              <div className="skeleton h-3 w-28 rounded" />
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 mb-5">
        <div className="skeleton h-3 w-24 rounded mb-3" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="skeleton w-2.5 h-2.5 rounded-full" />
                  <div className="space-y-1.5">
                    <div className="skeleton h-4 w-28 rounded" />
                    <div className="skeleton h-3 w-20 rounded" />
                  </div>
                </div>
              </div>
              <div className="skeleton h-9 w-32 rounded mb-3" />
              <div className="skeleton h-10 w-full rounded-xl mb-3" />
              <div className="flex gap-1.5">
                {[...Array(5)].map((_, j) => (
                  <div key={j} className="skeleton w-8 h-8 rounded-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 mb-4">
        <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="skeleton h-4 w-36 rounded mb-1" />
          <div className="skeleton h-3 w-48 rounded mb-4" />
          <div className="skeleton h-40 w-full rounded-xl" />
        </div>
      </div>
      <div className="px-4 mb-4">
        <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="space-y-1.5">
              <div className="skeleton h-4 w-36 rounded" />
              <div className="skeleton h-3 w-44 rounded" />
            </div>
            <div className="skeleton w-8 h-8 rounded-xl" />
          </div>
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="skeleton h-5 w-10 rounded-lg" />
                    <div className="skeleton h-3 w-20 rounded" />
                  </div>
                  <div className="skeleton h-5 w-16 rounded" />
                </div>
                <div className="flex gap-1.5">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="skeleton w-7 h-7 rounded-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GamesDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [jackpots, setJackpots] = useState<JackpotSnapshot[]>([]);
  const [recentDraws, setRecentDraws] = useState<DrawResult[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const triggerSync = useCallback(async () => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const res = await fetch('/api/sync-lottery');
      const data = await res.json();

      // 503 = service role key not configured — treat as soft warning, not error
      if (res.status === 503) {
        setSyncStatus('idle');
        setSyncError(data.error || 'Live sync not configured');
        return;
      }

      if (data.success || (data.synced && Object.keys(data.synced).length > 0)) {
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toLocaleTimeString());
        // Reload Supabase data after sync
        const [snaps, draws] = await Promise.all([
          lotteryService.getLatestJackpots(),
          lotteryService.getRecentDraws(10),
        ]);
        setJackpots(snaps);
        setRecentDraws(draws);
      } else {
        setSyncStatus('error');
        setSyncError(data.errors?.join(', ') || data.error || 'Sync failed');
      }
    } catch (err: any) {
      setSyncStatus('error');
      setSyncError(err.message || 'Network error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      const [snaps, draws] = await Promise.all([
        lotteryService.getLatestJackpots(),
        lotteryService.getRecentDraws(10),
      ]);
      if (!cancelled) {
        setJackpots(snaps);
        setRecentDraws(draws);
        setIsLoading(false);
      }
    }

    loadData();

    // Trigger live sync in background after initial load
    triggerSync();

    // Auto-sync every 5 minutes to keep data fresh
    const syncInterval = setInterval(() => {
      if (!cancelled) triggerSync();
    }, 5 * 60 * 1000);

    // Real-time: new draw inserted → prepend to feed
    const unsubDraws = lotteryService.subscribeToDrawResults((draw) => {
      setRecentDraws((prev) => [draw, ...prev].slice(0, 10));
    });

    // Real-time: jackpot updated → replace in list
    const unsubJackpots = lotteryService.subscribeToJackpots((snap) => {
      setJackpots((prev) => {
        const idx = prev.findIndex((j) => j.gameId === snap.gameId);
        if (idx === -1) return [snap, ...prev];
        const next = [...prev];
        next[idx] = snap;
        return next;
      });
    });

    return () => {
      cancelled = true;
      clearInterval(syncInterval);
      unsubDraws();
      unsubJackpots();
    };
  }, [triggerSync]);

  // Build game cards from live jackpot data
  const buildGameCards = () => {
    const gameOrder = ['powerball', 'mega-millions', 'millionaire-for-life', 'pick3', 'pick4'];
    return gameOrder.map((gameId) => {
      const meta = gamesMeta[gameId];
      const snap = jackpots.find((j) => j.gameId === gameId);
      const lastDraw = recentDraws.find((d) => d.gameId === gameId);

      // Use Supabase nextDrawDate if available, otherwise compute from schedule in ET
      const scheduleNext = getNextDrawDateTime(gameId);
      const nextDrawDate = snap?.nextDrawDate || scheduleNext.date;
      const nextDrawTime = snap?.nextDrawTime || scheduleNext.time;

      return {
        id: gameId,
        name: meta.name,
        shortName: meta.shortName,
        jackpot: snap?.jackpotAmount || jackpotFallbacks[gameId] || '—',
        jackpotLabel: 'Est. Jackpot',
        nextDrawDate,
        nextDrawTime,
        drawDays: meta.drawDays,
        lastDraw: {
          numbers: lastDraw?.numbers || [],
          bonusNumber: lastDraw?.bonusNumber ?? undefined,
          bonusLabel: meta.bonusLabel,
          bonusVariant: meta.bonusVariant,
        },
        lastDrawDate: lastDraw ? new Date(lastDraw.drawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—',
        color: meta.color,
        prizePool: snap?.cashValue ?? undefined,
        trending: (snap?.trending as 'up' | 'down' | 'neutral') ?? 'neutral',
        trendValue: snap?.trendValue ?? undefined,
        isJackpotRecord: snap?.isRecord ?? false,
      };
    });
  };

  const gameCards = buildGameCards();

  // Compute stats from live data
  const totalJackpot = jackpots
    .filter((j) => j.jackpotMillions)
    .reduce((sum, j) => sum + (j.jackpotMillions || 0), 0);

  return (
    <AppLayout>
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-screen-2xl mx-auto">
          {/* Hero Header */}
          <div className="px-4 pt-5 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="font-bold text-2xl" style={{ color: 'hsl(210, 40%, 95%)' }}>
                  Games Dashboard
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-sm" style={{ color: 'hsl(215, 20%, 50%)' }}>
                    Live jackpots · Real-time draws
                  </p>
                  {/* Live sync status badge */}
                  {syncStatus === 'syncing' && (
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)' }}>
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      Syncing live data…
                    </span>
                  )}
                  {syncStatus === 'synced' && (
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(34,197,94,0.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.25)' }}>
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400" />
                      Live · {lastSyncedAt}
                    </span>
                  )}
                  {syncStatus === 'error' && (
                    <button
                      onClick={triggerSync}
                      title={syncError || 'Sync failed — click to retry'}
                      className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full cursor-pointer"
                      style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}>
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400" />
                      Sync error · Retry
                    </button>
                  )}
                </div>
              </div>
              <div
                className="rounded-xl px-3 py-2 text-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0.06) 100%)',
                  border: '1px solid rgba(245,158,11,0.3)',
                }}
              >
                <p className="text-xs font-medium mb-0.5" style={{ color: 'hsl(38, 92%, 55%)' }}>
                  Combined
                </p>
                <p className="font-bold font-mono text-xl leading-none" style={{ color: 'hsl(38, 92%, 65%)' }}>
                  {totalJackpot > 0 ? `$${totalJackpot}M` : '—'}
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 45%)' }}>
                  jackpots
                </p>
              </div>
            </div>
          </div>

          {/* Stats Overview */}
          <div className="px-4 mb-4">
            <StatsOverviewBar jackpots={jackpots} recentDraws={recentDraws} />
          </div>

          {/* Game Cards */}
          <div className="px-4 mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'hsl(215, 20%, 40%)' }}>
              Active Games
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3">
              {gameCards.map((g) => (
                <GameCard key={g.id} {...g} />
              ))}
            </div>
          </div>

          {/* Jackpot Trend Chart */}
          <div className="px-4 mb-4">
            <JackpotTrendChart jackpots={jackpots} />
          </div>

          {/* Recent Draws Feed */}
          <div className="px-4 mb-4">
            <RecentDrawsFeed draws={recentDraws} />
          </div>

          {/* Disclaimer */}
          <div className="px-4 mb-6">
            <DisclaimerBanner />
          </div>
        </div>
      )}
    </AppLayout>
  );
}