'use client';

import React, { useState, useEffect } from 'react';
import LotteryBall from '@/components/ui/LotteryBall';
import { lotteryService, NumberFrequency } from '@/lib/services/lotteryService';

interface NumberStat {
  number: number;
  frequency: number;
  percentage: string;
  lastDraw: number;
  trend: 'rising' | 'falling' | 'stable';
}

interface HotColdListProps {
  gameId: string;
}

function toNumberStat(f: NumberFrequency, totalDraws: number): NumberStat {
  return {
    number: f.numberValue,
    frequency: f.frequency,
    percentage: `${((f.frequency / totalDraws) * 100).toFixed(1)}%`,
    lastDraw: f.lastDrawnDrawsAgo,
    trend: f.lastDrawnDrawsAgo <= 5 ? 'rising' : f.lastDrawnDrawsAgo >= 15 ? 'falling' : 'stable',
  };
}

export default function HotColdList({ gameId }: HotColdListProps) {
  const [tab, setTab] = useState<'hot' | 'cold' | 'overdue'>('hot');
  const [hot, setHot] = useState<NumberStat[]>([]);
  const [cold, setCold] = useState<NumberStat[]>([]);
  const [overdue, setOverdue] = useState<NumberStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    lotteryService.getNumberFrequencies(gameId).then((data) => {
      if (cancelled) return;
      const draws = data[0]?.drawsAnalyzed || 200;
      setHot(data.filter((d) => d.temperature === 'hot').slice(0, 5).map((d) => toNumberStat(d, draws)));
      setCold(data.filter((d) => d.temperature === 'cold').slice(0, 5).map((d) => toNumberStat(d, draws)));
      setOverdue(data.filter((d) => d.temperature === 'overdue').slice(0, 5).map((d) => toNumberStat(d, draws)));
      setIsLoading(false);
    });

    return () => { cancelled = true; };
  }, [gameId]);

  const tabConfig = {
    hot:     { label: '🔥 Hot',     color: '#fca5a5', bg: 'rgba(239,68,68,0.12)',    border: 'rgba(239,68,68,0.25)'    },
    cold:    { label: '❄️ Cold',    color: '#93c5fd', bg: 'rgba(96,165,250,0.12)',   border: 'rgba(96,165,250,0.25)'   },
    overdue: { label: '⏰ Overdue', color: '#fcd34d', bg: 'rgba(245,158,11,0.12)',   border: 'rgba(245,158,11,0.25)'   },
  };

  const dataMap = { hot, cold, overdue };
  const currentData = dataMap[tab];
  const maxFreq = currentData.length > 0 ? Math.max(...currentData.map((d) => d.frequency)) : 1;

  return (
    <div className="cosmic-card p-4">
      <h3 className="font-semibold text-sm mb-3" style={{ color: 'hsl(210, 40%, 90%)' }}>
        Number Rankings
      </h3>

      {/* Tabs */}
      <div
        className="flex rounded-xl p-1 mb-4 gap-1"
        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid hsl(222, 30%, 16%)' }}
      >
        {(Object.keys(tabConfig) as Array<'hot' | 'cold' | 'overdue'>).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 active:scale-95"
            style={{
              background: tab === t ? tabConfig[t].bg : 'transparent',
              border: tab === t ? `1px solid ${tabConfig[t].border}` : '1px solid transparent',
              color: tab === t ? tabConfig[t].color : 'hsl(215, 20%, 50%)',
            }}
          >
            {tabConfig[t].label}
          </button>
        ))}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {currentData.map((item, idx) => (
            <div
              key={item.number}
              className="flex items-center gap-3 py-2 px-2 rounded-xl transition-all duration-150"
              style={{
                background: idx === 0 ? tabConfig[tab].bg : 'rgba(255,255,255,0.02)',
                border: idx === 0 ? `1px solid ${tabConfig[tab].border}` : '1px solid transparent',
              }}
            >
              <span className="w-5 text-center font-mono text-xs font-bold" style={{ color: 'hsl(215, 20%, 40%)' }}>
                #{idx + 1}
              </span>
              <LotteryBall
                number={item.number}
                variant={tab === 'hot' ? 'red' : tab === 'overdue' ? 'gold' : 'default'}
                size="sm"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold" style={{ color: tabConfig[tab].color }}>
                    {item.frequency}x drawn
                  </span>
                  <span className="text-xs font-mono" style={{ color: 'hsl(215, 20%, 45%)' }}>
                    {tab === 'overdue' ? `${item.lastDraw} draws out` : item.percentage}
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(item.frequency / maxFreq) * 100}%`, background: tabConfig[tab].color, opacity: 0.7 }}
                  />
                </div>
              </div>
            </div>
          ))}
          {currentData.length === 0 && (
            <p className="text-xs text-center py-4" style={{ color: 'hsl(215, 20%, 45%)' }}>
              No {tab} numbers found for this game.
            </p>
          )}
        </div>
      )}
    </div>
  );
}