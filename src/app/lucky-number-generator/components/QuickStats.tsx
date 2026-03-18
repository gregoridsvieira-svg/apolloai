'use client';

import React, { useState, useEffect } from 'react';
import { GameOption } from './GameModeSelector';
import { lotteryService } from '@/lib/services/lotteryService';

interface QuickStatsProps {
  game: GameOption;
}

export default function QuickStats({ game }: QuickStatsProps) {
  const [hotCount, setHotCount] = useState(0);
  const [coldCount, setColdCount] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const [drawsAnalyzed, setDrawsAnalyzed] = useState(200);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    lotteryService.getNumberFrequencies(game.id).then((data) => {
      if (cancelled) return;
      setHotCount(data.filter((d) => d.temperature === 'hot').length);
      setColdCount(data.filter((d) => d.temperature === 'cold').length);
      setOverdueCount(data.filter((d) => d.temperature === 'overdue').length);
      setDrawsAnalyzed(data[0]?.drawsAnalyzed || 200);
      setLastUpdated(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
      setIsLoading(false);
    });

    return () => { cancelled = true; };
  }, [game.id]);

  const items = [
    { label: '🔥 Hot numbers',   value: hotCount,      color: '#fca5a5', bg: 'rgba(239,68,68,0.1)',    border: 'rgba(239,68,68,0.2)'    },
    { label: '❄️ Cold numbers',  value: coldCount,     color: '#93c5fd', bg: 'rgba(96,165,250,0.1)',   border: 'rgba(96,165,250,0.2)'   },
    { label: '⏰ Overdue',       value: overdueCount,  color: '#fcd34d', bg: 'rgba(245,158,11,0.1)',   border: 'rgba(245,158,11,0.2)'   },
    { label: '📊 Draws analyzed', value: drawsAnalyzed, color: '#6ee7b7', bg: 'rgba(52,211,153,0.1)',  border: 'rgba(52,211,153,0.2)'   },
  ];

  return (
    <div
      className="rounded-2xl p-3"
      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>
          {game.name} · Live snapshot
        </p>
        <p className="text-xs font-mono" style={{ color: 'hsl(215, 20%, 38%)' }}>
          {isLoading ? 'Loading...' : `Updated ${lastUpdated}`}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl px-2 py-2 text-center"
            style={{ background: item.bg, border: `1px solid ${item.border}` }}
          >
            {isLoading ? (
              <div className="skeleton h-6 w-8 mx-auto rounded mb-1" />
            ) : (
              <p className="font-bold font-mono text-base" style={{ color: item.color, fontVariantNumeric: 'tabular-nums' }}>
                {item.value}
              </p>
            )}
            <p className="text-xs mt-0.5 leading-tight" style={{ color: 'hsl(215, 20%, 45%)', fontSize: '0.6rem' }}>
              {item.label.split(' ').slice(1).join(' ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}