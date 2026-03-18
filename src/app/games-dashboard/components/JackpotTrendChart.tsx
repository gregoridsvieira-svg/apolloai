'use client';

import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,  } from 'recharts';
import { JackpotSnapshot } from '@/lib/services/lotteryService';

interface JackpotTrendChartProps {
  jackpots: JackpotSnapshot[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        className="px-3 py-2 rounded-xl text-sm"
        style={{
          background: 'hsl(222, 47%, 12%)',
          border: '1px solid hsl(222, 30%, 22%)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}
      >
        <p className="font-medium mb-1" style={{ color: 'hsl(215, 20%, 70%)' }}>{label}</p>
        <p className="font-bold font-mono" style={{ color: 'hsl(38, 92%, 55%)' }}>
          ${payload[0].value}M
        </p>
      </div>
    );
  }
  return null;
};

// Static fallback trend data (used when no live snapshots available)
const fallbackData = [
  { draw: 'Jan 6', jackpot: 20 }, { draw: 'Jan 25', jackpot: 84 },
  { draw: 'Jan 29', jackpot: 20 }, { draw: 'Feb 12', jackpot: 47 },
  { draw: 'Feb 26', jackpot: 98 }, { draw: 'Mar 1', jackpot: 142 },
  { draw: 'Mar 8', jackpot: 185 }, { draw: 'Mar 15', jackpot: 228 },
  { draw: 'Mar 17', jackpot: 245 },
];

export default function JackpotTrendChart({ jackpots }: JackpotTrendChartProps) {
  // Build chart data from live jackpot snapshots for Powerball
  const pbSnaps = jackpots.filter((j) => j.gameId === 'powerball' && j.jackpotMillions);
  const chartData = pbSnaps.length > 0
    ? pbSnaps.map((s) => ({
        draw: new Date(s.snapshotAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        jackpot: s.jackpotMillions || 0,
      }))
    : fallbackData;

  const currentJackpot = jackpots.find((j) => j.gameId === 'powerball')?.jackpotAmount || '$245M';

  return (
    <div className="cosmic-card p-4" style={{ minHeight: 220 }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>
            Powerball Jackpot Trend
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
            Live snapshots · Resets mark jackpot winners
          </p>
        </div>
        <span
          className="text-xs font-medium px-2 py-1 rounded-lg"
          style={{
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            color: 'hsl(38, 92%, 65%)',
          }}
        >
          {currentJackpot} current
        </span>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="jackpotGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" vertical={false} />
          <XAxis
            dataKey="draw"
            tick={{ fill: 'hsl(215, 20%, 45%)', fontSize: 10, fontFamily: 'DM Sans' }}
            axisLine={false} tickLine={false} interval={2}
          />
          <YAxis
            tick={{ fill: 'hsl(215, 20%, 45%)', fontSize: 10, fontFamily: 'DM Sans' }}
            axisLine={false} tickLine={false}
            tickFormatter={(v) => `$${v}M`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone" dataKey="jackpot"
            stroke="hsl(38, 92%, 50%)" strokeWidth={2}
            fill="url(#jackpotGradient)" dot={false}
            activeDot={{ r: 5, fill: 'hsl(38, 92%, 55%)', stroke: 'hsl(222, 47%, 9%)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}