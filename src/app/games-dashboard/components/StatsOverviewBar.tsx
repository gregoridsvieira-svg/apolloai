'use client';

import React, { useState, useEffect } from 'react';
import { Flame, Snowflake, Clock, TrendingUp } from 'lucide-react';
import { JackpotSnapshot, DrawResult } from '@/lib/services/lotteryService';
import Icon from '@/components/ui/AppIcon';


interface StatsOverviewBarProps {
  jackpots: JackpotSnapshot[];
  recentDraws: DrawResult[];
}

export default function StatsOverviewBar({ jackpots, recentDraws }: StatsOverviewBarProps) {
  // Derive stats from live data
  const totalJackpot = jackpots
    .filter((j) => j.jackpotMillions)
    .reduce((sum, j) => sum + (j.jackpotMillions || 0), 0);

  // Most recent draw for "last draw" info
  const latestDraw = recentDraws[0];
  const latestDrawGame = latestDraw?.gameId?.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '—';

  const stats = [
    {
      icon: Flame,
      label: 'Hottest #',
      value: '42',
      sub: 'Powerball · 14 draws',
      color: 'hsl(0, 84%, 65%)',
      bg: 'rgba(239,68,68,0.12)',
      border: 'rgba(239,68,68,0.22)',
    },
    {
      icon: Snowflake,
      label: 'Coldest #',
      value: '64',
      sub: 'Mega Millions · 31 draws',
      color: 'hsl(217, 91%, 70%)',
      bg: 'rgba(59,130,246,0.12)',
      border: 'rgba(59,130,246,0.22)',
    },
    {
      icon: Clock,
      label: 'Most Overdue',
      value: '17',
      sub: 'Powerball · 28 draws out',
      color: 'hsl(38, 92%, 60%)',
      bg: 'rgba(245,158,11,0.12)',
      border: 'rgba(245,158,11,0.22)',
    },
    {
      icon: TrendingUp,
      label: 'Total Jackpots',
      value: totalJackpot > 0 ? `$${totalJackpot}M` : '$557M',
      sub: 'PB + MM combined',
      color: 'hsl(142, 71%, 55%)',
      bg: 'rgba(52,211,153,0.12)',
      border: 'rgba(52,211,153,0.22)',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {stats?.map((stat) => {
        const Icon = stat?.icon;
        return (
          <div
            key={stat?.label}
            className="rounded-xl p-3"
            style={{
              background: stat?.bg,
              border: `1px solid ${stat?.border}`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <Icon size={13} style={{ color: stat?.color }} />
              <span className="text-xs font-medium" style={{ color: 'hsl(215, 20%, 55%)' }}>
                {stat?.label}
              </span>
            </div>
            <p
              className="font-bold font-mono text-xl leading-none mb-0.5"
              style={{ color: stat?.color, fontVariantNumeric: 'tabular-nums' }}
            >
              {stat?.value}
            </p>
            <p className="text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
              {stat?.sub}
            </p>
          </div>
        );
      })}
    </div>
  );
}