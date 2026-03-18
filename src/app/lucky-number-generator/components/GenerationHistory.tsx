'use client';

import React from 'react';
import LotteryBall from '@/components/ui/LotteryBall';
import { Clock, Trash2, Copy } from 'lucide-react';
import { toast } from 'sonner';

export interface HistoryEntry {
  id: string;
  game: string;
  gameShort: string;
  gameColor: string;
  numbers: number[];
  bonusNumber?: number;
  bonusLabel?: string;
  confidence: number;
  mode?: string;
  generatedAt: string;
}

interface GenerationHistoryProps {
  history: HistoryEntry[];
  onClear: () => void;
}

function getConfidenceColor(score: number) {
  if (score >= 75) return 'hsl(142, 71%, 55%)';
  if (score >= 55) return 'hsl(38, 92%, 55%)';
  return 'hsl(0, 84%, 60%)';
}

export default function GenerationHistory({ history, onClear }: GenerationHistoryProps) {
  if (history.length === 0) {
    return (
      <div className="cosmic-card p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'hsl(215, 20%, 45%)' }}>
          Generation History
        </h3>
        <div className="flex flex-col items-center gap-2 py-6">
          <Clock size={28} style={{ color: 'hsl(215, 20%, 30%)' }} />
          <p className="text-sm font-medium" style={{ color: 'hsl(215, 20%, 40%)' }}>
            No generated sets yet
          </p>
          <p className="text-xs text-center" style={{ color: 'hsl(215, 20%, 35%)' }}>
            Your last 5 generated number sets will appear here
          </p>
        </div>
      </div>
    );
  }

  const handleCopy = (entry: HistoryEntry) => {
    const text = `${entry.game}: ${entry.numbers.join(', ')}${entry.bonusNumber ? ` + ${entry.bonusLabel || 'Bonus'}: ${entry.bonusNumber}` : ''}`;
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Numbers copied to clipboard!');
    });
  };

  return (
    <div className="cosmic-card p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(215, 20%, 45%)' }}>
          Generation History
        </h3>
        <button
          onClick={onClear}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-all duration-150 active:scale-95"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            color: '#fca5a5',
          }}
        >
          <Trash2 size={11} />
          Clear
        </button>
      </div>

      <div className="space-y-2.5">
        {history.map((entry, idx) => (
          <div
            key={entry.id}
            className="rounded-xl p-3 transition-all duration-150"
            style={{
              background: idx === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
              border: idx === 0 ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded font-mono"
                  style={{
                    background: `${entry.gameColor}20`,
                    border: `1px solid ${entry.gameColor}35`,
                    color: entry.gameColor,
                  }}
                >
                  {entry.gameShort}
                </span>
                {entry.mode && (
                  <span className="text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
                    {entry.mode}
                  </span>
                )}
                <span
                  className="text-xs font-bold font-mono"
                  style={{ color: getConfidenceColor(entry.confidence) }}
                >
                  {entry.confidence}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: 'hsl(215, 20%, 40%)' }}>
                  {entry.generatedAt}
                </span>
                <button
                  onClick={() => handleCopy(entry)}
                  className="p-1 rounded-lg transition-all duration-100 active:scale-90"
                  style={{ background: 'rgba(255,255,255,0.05)' }}
                  aria-label="Copy numbers"
                >
                  <Copy size={11} style={{ color: 'hsl(215, 20%, 50%)' }} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {entry.numbers.map((num, i) => (
                <LotteryBall key={i} number={num} variant="default" size="sm" />
              ))}
              {entry.bonusNumber !== undefined && (
                <>
                  <span className="text-xs" style={{ color: 'hsl(215, 20%, 40%)' }}>+</span>
                  <LotteryBall number={entry.bonusNumber} variant="gold" size="sm" />
                  {entry.bonusLabel && (
                    <span className="text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
                      {entry.bonusLabel}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}