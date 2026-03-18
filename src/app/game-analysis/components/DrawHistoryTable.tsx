'use client';

import React, { useState, useEffect } from 'react';
import LotteryBall from '@/components/ui/LotteryBall';
import Badge from '@/components/ui/Badge';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { lotteryService, DrawResult } from '@/lib/services/lotteryService';

type SortKey = 'date' | 'jackpot' | 'matchFive';
type SortDir = 'asc' | 'desc';

export default function DrawHistoryTable() {
  const [draws, setDraws] = useState<DrawResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    lotteryService.getDrawHistory('powerball', 10).then((data) => {
      if (!cancelled) {
        setDraws(data);
        setIsLoading(false);
      }
    });

    // Real-time: new draw inserted → prepend
    const unsub = lotteryService.subscribeToDrawResults((draw) => {
      if (draw.gameId === 'powerball') {
        setDraws((prev) => [draw, ...prev].slice(0, 10));
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('desc'); }
  };

  const sorted = [...draws].sort((a, b) => {
    if (sortKey === 'matchFive') return sortDir === 'desc' ? b.matchFive - a.matchFive : a.matchFive - b.matchFive;
    return 0;
  });

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ChevronUp size={10} style={{ color: 'hsl(215, 20%, 35%)' }} />;
    return sortDir === 'desc'
      ? <ChevronDown size={10} style={{ color: 'hsl(38, 92%, 60%)' }} />
      : <ChevronUp size={10} style={{ color: 'hsl(38, 92%, 60%)' }} />;
  };

  return (
    <div className="cosmic-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>Draw History</h3>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>Last 10 official draws · Live</p>
        </div>
        <span className="text-xs font-mono" style={{ color: 'hsl(215, 20%, 45%)' }}>Powerball</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-10 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="overflow-x-auto -mx-1 scrollbar-thin">
          <table className="w-full text-xs min-w-[560px]">
            <thead>
              <tr style={{ borderBottom: '1px solid hsl(222, 30%, 18%)' }}>
                <th className="text-left py-2 px-2 font-semibold cursor-pointer select-none" style={{ color: 'hsl(215, 20%, 50%)' }} onClick={() => handleSort('date')}>
                  <span className="flex items-center gap-1">Date <SortIcon col="date" /></span>
                </th>
                <th className="text-left py-2 px-2 font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>Draw #</th>
                <th className="text-left py-2 px-2 font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>Numbers</th>
                <th className="text-center py-2 px-2 font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>PB</th>
                <th className="text-right py-2 px-2 font-semibold cursor-pointer select-none" style={{ color: 'hsl(215, 20%, 50%)' }} onClick={() => handleSort('jackpot')}>
                  <span className="flex items-center justify-end gap-1">Jackpot <SortIcon col="jackpot" /></span>
                </th>
                <th className="text-center py-2 px-2 font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>PP</th>
                <th className="text-center py-2 px-2 font-semibold cursor-pointer select-none" style={{ color: 'hsl(215, 20%, 50%)' }} onClick={() => handleSort('matchFive')}>
                  <span className="flex items-center justify-center gap-1">M5 <SortIcon col="matchFive" /></span>
                </th>
                <th className="text-center py-2 px-2 font-semibold" style={{ color: 'hsl(215, 20%, 50%)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((draw, idx) => {
                const dateLabel = new Date(draw.drawDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                return (
                  <tr
                    key={draw.id}
                    className="transition-all duration-100"
                    style={{ borderBottom: '1px solid hsl(222, 30%, 14%)', background: idx % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = idx % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent'; }}
                  >
                    <td className="py-2.5 px-2 font-medium" style={{ color: 'hsl(210, 40%, 80%)', whiteSpace: 'nowrap' }}>{dateLabel}</td>
                    <td className="py-2.5 px-2 font-mono" style={{ color: 'hsl(215, 20%, 45%)' }}>{draw.drawNumber || '—'}</td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-1">
                        {draw.numbers.map((n, i) => <LotteryBall key={i} number={n} variant="white" size="sm" />)}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      {draw.bonusNumber !== null && draw.bonusNumber !== undefined
                        ? <LotteryBall number={draw.bonusNumber} variant="red" size="sm" />
                        : <span style={{ color: 'hsl(215, 20%, 40%)' }}>—</span>}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold font-mono" style={{ color: 'hsl(38, 92%, 60%)', fontVariantNumeric: 'tabular-nums' }}>{draw.jackpotAmount}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-xs" style={{ color: 'hsl(262, 83%, 70%)' }}>{draw.powerPlay || '—'}</td>
                    <td className="py-2.5 px-2 text-center font-mono font-bold" style={{ color: draw.matchFive > 0 ? 'hsl(38, 92%, 60%)' : 'hsl(215, 20%, 40%)' }}>{draw.matchFive}</td>
                    <td className="py-2.5 px-2 text-center">
                      {draw.jackpotWon ? <Badge variant="success">Won</Badge> : <Badge variant="neutral">Rolled</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}