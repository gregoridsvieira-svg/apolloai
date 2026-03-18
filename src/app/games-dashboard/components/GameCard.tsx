'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import LotteryBall from '@/components/ui/LotteryBall';
import { ChevronRight, Clock, Trophy, TrendingUp, AlertTriangle } from 'lucide-react';

interface DrawResult {
  numbers: number[];
  bonusNumber?: number;
  bonusLabel?: string;
  bonusVariant?: 'gold' | 'red' | 'white';
}

interface GameCardProps {
  id: string;
  name: string;
  shortName: string;
  jackpot: string;
  jackpotLabel?: string;
  nextDrawDate: string;
  nextDrawTime: string;
  drawDays: string;
  lastDraw: DrawResult;
  lastDrawDate: string;
  color: 'red' | 'blue' | 'purple' | 'green' | 'orange';
  isJackpotRecord?: boolean;
  prizePool?: string;
  trending?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  alert?: string;
}

const colorMap = {
  red: {
    gradient: 'linear-gradient(135deg, rgba(239,68,68,0.15) 0%, rgba(239,68,68,0.05) 100%)',
    border: 'rgba(239,68,68,0.25)',
    accent: 'hsl(0, 84%, 65%)',
    dot: 'hsl(0, 84%, 60%)',
    glow: 'rgba(239,68,68,0.15)',
  },
  blue: {
    gradient: 'linear-gradient(135deg, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0.05) 100%)',
    border: 'rgba(59,130,246,0.25)',
    accent: 'hsl(217, 91%, 70%)',
    dot: 'hsl(217, 91%, 60%)',
    glow: 'rgba(59,130,246,0.15)',
  },
  purple: {
    gradient: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(139,92,246,0.05) 100%)',
    border: 'rgba(139,92,246,0.25)',
    accent: 'hsl(262, 83%, 75%)',
    dot: 'hsl(262, 83%, 58%)',
    glow: 'rgba(139,92,246,0.15)',
  },
  green: {
    gradient: 'linear-gradient(135deg, rgba(52,211,153,0.12) 0%, rgba(52,211,153,0.04) 100%)',
    border: 'rgba(52,211,153,0.22)',
    accent: 'hsl(162, 73%, 60%)',
    dot: 'hsl(162, 73%, 45%)',
    glow: 'rgba(52,211,153,0.12)',
  },
  orange: {
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0.05) 100%)',
    border: 'rgba(245,158,11,0.25)',
    accent: 'hsl(38, 92%, 65%)',
    dot: 'hsl(38, 92%, 50%)',
    glow: 'rgba(245,158,11,0.15)',
  },
};

function useCountdown(targetDate: string, targetTime: string) {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();

      let target: Date | null = null;

      // If we have a real nextDrawDate from Supabase, use it
      if (targetDate) {
        // Combine date + time (time is in HH:MM format, ET)
        const timePart = targetTime || '22:00';
        const [hh, mm] = timePart.split(':').map(Number);
        const candidate = new Date(targetDate);
        candidate.setHours(hh, mm, 0, 0);
        if (candidate.getTime() > now.getTime()) {
          target = candidate;
        }
      }

      // Fallback: compute next draw from schedule if no valid target
      if (!target) {
        // Default: next occurrence of 10:59 PM
        const fallback = new Date(now);
        fallback.setHours(22, 59, 0, 0);
        if (fallback.getTime() <= now.getTime()) {
          fallback.setDate(fallback.getDate() + 1);
        }
        target = fallback;
      }

      const diff = target.getTime() - now.getTime();
      if (diff > 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds });
      } else {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [targetDate, targetTime]);

  return timeLeft;
}

export default function GameCard({
  id,
  name,
  shortName,
  jackpot,
  jackpotLabel = 'Est. Jackpot',
  nextDrawDate,
  nextDrawTime,
  drawDays,
  lastDraw,
  lastDrawDate,
  color,
  isJackpotRecord = false,
  prizePool,
  trending,
  trendValue,
  alert,
}: GameCardProps) {
  const c = colorMap[color];
  const { hours, minutes, seconds } = useCountdown(nextDrawDate, nextDrawTime);

  return (
    <div
      className="rounded-2xl p-4 transition-all duration-200 cursor-pointer active:scale-[0.98]"
      style={{
        background: c.gradient,
        border: `1px solid ${c.border}`,
        boxShadow: `0 4px 20px ${c.glow}`,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: c.dot, boxShadow: `0 0 8px ${c.dot}` }}
          />
          <div>
            <h3 className="font-bold text-base leading-tight" style={{ color: 'hsl(210, 40%, 95%)' }}>
              {name}
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
              {drawDays}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isJackpotRecord && (
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{
                background: 'rgba(245,158,11,0.2)',
                border: '1px solid rgba(245,158,11,0.4)',
                color: 'hsl(38, 92%, 65%)',
              }}
            >
              RECORD
            </span>
          )}
          {alert && (
            <AlertTriangle size={14} style={{ color: 'hsl(38, 92%, 60%)' }} />
          )}
        </div>
      </div>

      {/* Jackpot */}
      <div className="mb-3">
        <p className="text-xs font-medium mb-0.5" style={{ color: 'hsl(215, 20%, 55%)' }}>
          {jackpotLabel}
        </p>
        <div className="flex items-end gap-2">
          <span
            className="font-bold leading-none font-mono"
            style={{
              fontSize: '1.875rem',
              color: c.accent,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {jackpot}
          </span>
          {trending && trendValue && (
            <div className="flex items-center gap-0.5 mb-1">
              <TrendingUp
                size={12}
                style={{
                  color: trending === 'up' ? 'hsl(142, 71%, 55%)' : 'hsl(0, 84%, 60%)',
                  transform: trending === 'down' ? 'scaleY(-1)' : 'none',
                }}
              />
              <span
                className="text-xs font-medium"
                style={{
                  color: trending === 'up' ? 'hsl(142, 71%, 55%)' : 'hsl(0, 84%, 60%)',
                }}
              >
                {trendValue}
              </span>
            </div>
          )}
        </div>
        {prizePool && (
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 45%)' }}>
            Cash value: {prizePool}
          </p>
        )}
      </div>

      {/* Countdown */}
      <div
        className="flex items-center gap-3 rounded-xl px-3 py-2 mb-3"
        style={{
          background: 'rgba(0,0,0,0.2)',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <Clock size={13} style={{ color: 'hsl(215, 20%, 50%)' }} />
        <span className="text-xs" style={{ color: 'hsl(215, 20%, 55%)' }}>
          Next draw:
        </span>
        <div className="flex items-center gap-1 ml-auto">
          <span className="countdown-digit" style={{ fontSize: '1rem' }}>
            {String(hours).padStart(2, '0')}
          </span>
          <span style={{ color: 'hsl(38, 92%, 50%)', fontWeight: 700 }}>:</span>
          <span className="countdown-digit" style={{ fontSize: '1rem' }}>
            {String(minutes).padStart(2, '0')}
          </span>
          <span style={{ color: 'hsl(38, 92%, 50%)', fontWeight: 700 }}>:</span>
          <span className="countdown-digit" style={{ fontSize: '1rem' }}>
            {String(seconds).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Last Draw Numbers */}
      <div className="mb-3">
        <p className="text-xs mb-2 font-medium" style={{ color: 'hsl(215, 20%, 50%)' }}>
          Last draw · {lastDrawDate}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          {lastDraw.numbers.map((num, i) => (
            <LotteryBall key={i} number={num} variant="default" size="sm" />
          ))}
          {lastDraw.bonusNumber !== undefined && (
            <>
              <span style={{ color: 'hsl(215, 20%, 40%)' }} className="text-xs mx-0.5">+</span>
              <LotteryBall
                number={lastDraw.bonusNumber}
                variant={lastDraw.bonusVariant || 'gold'}
                size="sm"
              />
              {lastDraw.bonusLabel && (
                <span className="text-xs font-medium ml-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
                  {lastDraw.bonusLabel}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Action Row */}
      <div className="flex items-center gap-2">
        <Link
          href={`/game-analysis?game=${id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: 'hsl(215, 20%, 70%)',
          }}
        >
          Analysis
          <ChevronRight size={12} />
        </Link>
        <Link
          href={`/lucky-number-generator?game=${id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-95"
          style={{
            background: `${c.glow}`,
            border: `1px solid ${c.border}`,
            color: c.accent,
          }}
        >
          Generate
          <Trophy size={12} />
        </Link>
      </div>
    </div>
  );
}