'use client';

import React, { useState, useEffect } from 'react';
import LotteryBall from '@/components/ui/LotteryBall';
import Badge from '@/components/ui/Badge';
import { RefreshCw, ChevronDown } from 'lucide-react';
import { DrawResult } from '@/lib/services/lotteryService';
import { lotteryService } from '@/lib/services/lotteryService';

interface RecentDrawsFeedProps {
  draws: DrawResult[];
}

const gameColorMap: Record<string, string> = {
  powerball:        'hsl(0, 84%, 65%)',
  'mega-millions':  'hsl(217, 91%, 65%)',
  cash4life:        'hsl(142, 71%, 55%)',
  'lucky-for-life': 'hsl(38, 92%, 60%)',
  pick3:            'hsl(262, 83%, 65%)',
  pick4:            'hsl(262, 83%, 65%)',
};

const gameShortMap: Record<string, string> = {
  powerball:        'PB',
  'mega-millions':  'MM',
  cash4life:        'C4L',
  'lucky-for-life': 'LFL',
  pick3:            'P3',
  pick4:            'P4',
};

const bonusVariantMap: Record<string, 'gold' | 'red' | 'white'> = {
  powerball:        'red',
  'mega-millions':  'gold',
  cash4life:        'gold',
  'lucky-for-life': 'gold',
};

export default function RecentDrawsFeed({ draws }: RecentDrawsFeedProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [localDraws, setLocalDraws] = useState<DrawResult[]>(draws);

  // Sync when parent draws prop changes
  React.useEffect(() => {
    setLocalDraws(draws);
  }, [draws]);

  const displayed = showAll ? localDraws : localDraws.slice(0, 4);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    const fresh = await lotteryService.getRecentDraws(10);
    setLocalDraws(fresh);
    setIsRefreshing(false);
  };

  const lastUpdated = localDraws[0]
    ? new Date(localDraws[0].drawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : '—';

  return (
    <div className="cosmic-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>
            Recent Draw Results
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
            Last updated: {localDraws[0]?.drawTime || '—'} · {lastUpdated}
          </p>
        </div>
        <button
          onClick={handleRefresh}
          className="p-2 rounded-xl transition-all duration-150 active:scale-95"
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
          aria-label="Refresh draw results"
        >
          <RefreshCw
            size={14}
            className={isRefreshing ? 'animate-spin' : ''}
            style={{ color: 'hsl(215, 20%, 55%)' }}
          />
        </button>
      </div>

      <div className="space-y-2">
        {displayed.map((draw) => {
          const color = gameColorMap[draw.gameId] || 'hsl(215,20%,50%)';
          const short = gameShortMap[draw.gameId] || draw.gameId.toUpperCase();
          const bonusVariant = bonusVariantMap[draw.gameId] || 'gold';
          const dateLabel = new Date(draw.drawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

          return (
            <div
              key={draw.id}
              className="rounded-xl p-3 transition-all duration-150"
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-lg"
                    style={{
                      background: `${color}22`,
                      border: `1px solid ${color}44`,
                      color,
                    }}
                  >
                    {short}
                  </span>
                  <span className="text-xs" style={{ color: 'hsl(215, 20%, 55%)' }}>
                    {dateLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-bold font-mono"
                    style={{ color: 'hsl(38, 92%, 60%)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {draw.jackpotAmount}
                  </span>
                  {draw.jackpotWon ? (
                    <Badge variant="success">🏆 Won</Badge>
                  ) : (
                    <Badge variant="neutral">Rolled</Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {draw.numbers.map((num, i) => (
                  <LotteryBall key={i} number={num} variant="white" size="sm" />
                ))}
                {draw.bonusNumber !== null && draw.bonusNumber !== undefined && (
                  <>
                    <span style={{ color: 'hsl(215, 20%, 40%)' }} className="text-xs">+</span>
                    <LotteryBall number={draw.bonusNumber} variant={bonusVariant} size="sm" />
                    {draw.bonusLabel && (
                      <span className="text-xs font-medium" style={{ color: 'hsl(215, 20%, 45%)' }}>
                        {draw.bonusLabel}
                      </span>
                    )}
                  </>
                )}
              </div>

              {(draw.matchFive > 0 || draw.matchFour > 0) && (
                <div className="flex items-center gap-3 mt-2">
                  {draw.matchFive > 0 && (
                    <span className="text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
                      <span style={{ color: 'hsl(38, 92%, 55%)' }}>{draw.matchFive}</span> Match-5
                    </span>
                  )}
                  {draw.matchFour > 0 && (
                    <span className="text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
                      <span style={{ color: 'hsl(215, 20%, 65%)' }}>{draw.matchFour}</span> Match-4
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {localDraws.length > 4 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="w-full mt-3 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 active:scale-95"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: 'hsl(215, 20%, 55%)',
          }}
        >
          {showAll ? 'Show less' : `Show ${localDraws.length - 4} more`}
          <ChevronDown
            size={13}
            style={{ transform: showAll ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
          />
        </button>
      )}
    </div>
  );
}