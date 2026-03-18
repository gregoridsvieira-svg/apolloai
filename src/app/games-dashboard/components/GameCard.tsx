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

      // Convert current time to ET (EDT = UTC-4 in March–November, EST = UTC-5 Nov–March)
      // Approximate: use UTC-4 (EDT) for spring/summer, UTC-5 (EST) for fall/winter
      const month = now.getUTCMonth(); // 0=Jan, 11=Dec
      const etOffsetHours = (month >= 2 && month <= 10) ? -4 : -5; // EDT Mar-Nov, EST Nov-Mar
      const etOffsetMs = etOffsetHours * 60 * 60 * 1000;
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const etNow = new Date(utcMs + etOffsetMs);

      let target: Date | null = null;

      if (targetDate) {
        // Parse the target date as an ET date, combine with the draw time
        const timePart = targetTime || '22:00';
        const [hh, mm] = timePart.split(':').map(Number);
        // Build the target as an ET datetime
        const [yyyy, mo, dd] = targetDate.split('-').map(Number);
        const etTarget = new Date(yyyy, mo - 1, dd, hh, mm, 0, 0);
        // etTarget is in local time — convert to UTC for comparison
        // We need to express etTarget as UTC: etTarget_UTC = etTarget_ET - etOffset
        const etTargetUTC = new Date(etTarget.getTime() - etOffsetMs);
        if (etTargetUTC.getTime() > now.getTime()) {
          target = etTargetUTC;
        }
      }

      // Fallback: compute next occurrence of the draw time in ET
      if (!target) {
        const timePart = targetTime || '22:59';
        const [hh, mm] = timePart.split(':').map(Number);
        // Build candidate in ET for today
        const etCandidate = new Date(etNow);
        etCandidate.setHours(hh, mm, 0, 0);
        if (etCandidate.getTime() <= etNow.getTime()) {
          etCandidate.setDate(etCandidate.getDate() + 1);
        }
        // Convert back to UTC
        target = new Date(etCandidate.getTime() - etOffsetMs);
      }

      const diff = target.getTime() - now.getTime();
      if (diff > 0) {
        const totalSeconds = Math.floor(diff / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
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