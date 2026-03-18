'use client';

import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { lotteryService, DrawResult } from '@/lib/services/lotteryService';

interface JackpotHistoryChartProps {
  gameId?: string;
}

interface ChartPoint {
  date: string;
  amount: number;
  winner: boolean;
  winnersCount: number;
}

function parseJackpotMillions(jackpotAmount: string): number {
  if (!jackpotAmount || jackpotAmount === '—') return 0;
  // Handle formats like "$450M", "$1.2B", "450", "$450,000,000"
  const clean = jackpotAmount.replace(/[$,\s]/g, '').toUpperCase();
  if (clean.endsWith('B')) return parseFloat(clean) * 1000;
  if (clean.endsWith('M')) return parseFloat(clean);
  const num = parseFloat(clean);
  if (!isNaN(num)) {
    // If it's a raw number > 1,000,000 it's in dollars
    return num > 1_000_000 ? num / 1_000_000 : num;
  }
  return 0;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const point: ChartPoint = payload[0].payload;
    return (
      <div
        className="px-3 py-2 rounded-xl text-xs"
        style={{
          background: 'hsl(222, 47%, 12%)',
          border: '1px solid hsl(222, 30%, 22%)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}
      >
        <p className="font-medium mb-1" style={{ color: 'hsl(215, 20%, 70%)' }}>
          {label}
        </p>
        <p className="font-bold font-mono" style={{ color: 'hsl(38, 92%, 55%)' }}>
          ${point.amount.toFixed(0)}M
        </p>
        {point.winner && (
          <p className="mt-1" style={{ color: 'hsl(142, 71%, 55%)' }}>
            🏆 Jackpot won — reset
            {point.winnersCount > 0 && ` (${point.winnersCount} winner${point.winnersCount > 1 ? 's' : ''})`}
          </p>
        )}
      </div>
    );
  }
  return null;
};

export default function JackpotHistoryChart({ gameId = 'powerball' }: JackpotHistoryChartProps) {
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [winnerCount, setWinnerCount] = useState(0);
  const [dateRange, setDateRange] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    lotteryService.getDrawHistory(gameId, 30).then((draws: DrawResult[]) => {
      if (cancelled) return;

      if (!draws || draws.length === 0) {
        setChartData([]);
        setIsLoading(false);
        return;
      }

      // Sort ascending by date
      const sorted = [...draws].sort(
        (a, b) => new Date(a.drawDate).getTime() - new Date(b.drawDate).getTime()
      );

      const points: ChartPoint[] = sorted.map((d) => {
        const dateObj = new Date(d.drawDate);
        const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return {
          date: label,
          amount: parseJackpotMillions(d.jackpotAmount),
          winner: d.jackpotWon,
          winnersCount: d.winnersCount || 0,
        };
      });

      const winners = points.filter((p) => p.winner);
      setWinnerCount(winners.length);

      if (sorted.length >= 2) {
        const first = new Date(sorted[0].drawDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        const last = new Date(sorted[sorted.length - 1].drawDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        setDateRange(first === last ? first : `${first} – ${last}`);
      }

      setChartData(points);
      setIsLoading(false);
    });

    return () => { cancelled = true; };
  }, [gameId]);

  const winnerDates = chartData.filter((p) => p.winner).map((p) => p.date);

  return (
    <div className="cosmic-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>
            Jackpot History
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
            {isLoading
              ? 'Loading…'
              : chartData.length > 0
              ? `${dateRange} · ${winnerCount} jackpot winner${winnerCount !== 1 ? 's' : ''}`
              : 'No data available'}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: 'hsl(38, 92%, 50%)' }} />
            <span style={{ color: 'hsl(215, 20%, 50%)' }}>Jackpot</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: 'hsl(142, 71%, 55%)' }} />
            <span style={{ color: 'hsl(215, 20%, 50%)' }}>Winner</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="skeleton h-[180px] w-full rounded-xl" />
      ) : chartData.length === 0 ? (
        <div
          className="flex items-center justify-center h-[180px] rounded-xl text-xs"
          style={{ background: 'rgba(255,255,255,0.02)', color: 'hsl(215, 20%, 40%)' }}
        >
          No jackpot history available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="histGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 16%)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: 'hsl(215, 20%, 40%)', fontSize: 9, fontFamily: 'DM Sans' }}
              axisLine={false}
              tickLine={false}
              interval={Math.max(0, Math.floor(chartData.length / 6) - 1)}
            />
            <YAxis
              tick={{ fill: 'hsl(215, 20%, 40%)', fontSize: 9, fontFamily: 'DM Sans' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v}M`}
            />
            <Tooltip content={<CustomTooltip />} />
            {winnerDates.map((d) => (
              <ReferenceLine key={d} x={d} stroke="rgba(52,211,153,0.5)" strokeDasharray="4 2" />
            ))}
            <Area
              type="monotone"
              dataKey="amount"
              stroke="hsl(38, 92%, 50%)"
              strokeWidth={2}
              fill="url(#histGradient)"
              dot={false}
              activeDot={{ r: 4, fill: 'hsl(38, 92%, 55%)', stroke: 'hsl(222, 47%, 9%)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}