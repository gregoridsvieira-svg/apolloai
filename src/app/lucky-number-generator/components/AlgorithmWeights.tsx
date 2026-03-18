'use client';

import React from 'react';
import { Flame, Clock, Target, TrendingUp, Info } from 'lucide-react';
import Icon from '@/components/ui/AppIcon';


export interface Weights {
  frequency: number;
  overdue: number;
  positional: number;
  delta: number;
}

interface AlgorithmWeightsProps {
  weights: Weights;
  onChange: (weights: Weights) => void;
}

const weightConfig = [
  {
    key: 'frequency' as keyof Weights,
    label: 'Hot Frequency',
    icon: Flame,
    color: '#fca5a5',
    accentColor: 'rgba(239,68,68,0.15)',
    borderColor: 'rgba(239,68,68,0.25)',
    description: 'Favor numbers drawn more than statistical average',
  },
  {
    key: 'overdue' as keyof Weights,
    label: 'Overdue Numbers',
    icon: Clock,
    color: '#fcd34d',
    accentColor: 'rgba(245,158,11,0.15)',
    borderColor: 'rgba(245,158,11,0.25)',
    description: 'Include numbers statistically due based on gap analysis',
  },
  {
    key: 'positional' as keyof Weights,
    label: 'Positional Bias',
    icon: Target,
    color: '#93c5fd',
    accentColor: 'rgba(96,165,250,0.15)',
    borderColor: 'rgba(96,165,250,0.25)',
    description: 'Use positional frequency — which numbers appear in each ball slot',
  },
  {
    key: 'delta' as keyof Weights,
    label: 'Delta Spacing',
    icon: TrendingUp,
    color: '#6ee7b7',
    accentColor: 'rgba(52,211,153,0.12)',
    borderColor: 'rgba(52,211,153,0.22)',
    description: 'Space numbers using historical gap distribution (delta system)',
  },
];

export default function AlgorithmWeights({ weights, onChange }: AlgorithmWeightsProps) {
  const [showInfo, setShowInfo] = React.useState<string | null>(null);

  const total = Object.values(weights).reduce((s, v) => s + v, 0);

  const handleChange = (key: keyof Weights, value: number) => {
    onChange({ ...weights, [key]: value });
  };

  const handlePreset = (preset: 'balanced' | 'hot' | 'overdue' | 'delta') => {
    const presets = {
      balanced: { frequency: 25, overdue: 25, positional: 25, delta: 25 },
      hot: { frequency: 60, overdue: 15, positional: 15, delta: 10 },
      overdue: { frequency: 15, overdue: 60, positional: 15, delta: 10 },
      delta: { frequency: 20, overdue: 20, positional: 20, delta: 40 },
    };
    onChange(presets[preset]);
  };

  return (
    <div className="cosmic-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(215, 20%, 45%)' }}>
            Algorithm Weights
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 40%)' }}>
            Drag to adjust influence of each statistical factor
          </p>
        </div>
        <div
          className="text-xs font-mono font-bold px-2 py-1 rounded-lg"
          style={{
            background: total === 100 ? 'rgba(52,211,153,0.12)' : 'rgba(239,68,68,0.12)',
            border: `1px solid ${total === 100 ? 'rgba(52,211,153,0.3)' : 'rgba(239,68,68,0.3)'}`,
            color: total === 100 ? 'hsl(142, 71%, 60%)' : 'hsl(0, 84%, 65%)',
          }}
        >
          {total}% / 100%
        </div>
      </div>

      {/* Presets */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-0.5 scrollbar-thin">
        {[
          { key: 'balanced', label: '⚖️ Balanced' },
          { key: 'hot', label: '🔥 Hot Focus' },
          { key: 'overdue', label: '⏰ Overdue' },
          { key: 'delta', label: '📐 Delta' },
        ].map((p) => (
          <button
            key={p.key}
            onClick={() => handlePreset(p.key as any)}
            className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 active:scale-95"
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: 'hsl(215, 20%, 60%)',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Weight Sliders */}
      <div className="space-y-4">
        {weightConfig.map((w) => {
          const Icon = w.icon;
          const value = weights[w.key];
          const pct = (value / 100) * 100;

          return (
            <div key={w.key}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ background: w.accentColor, border: `1px solid ${w.borderColor}` }}
                  >
                    <Icon size={12} style={{ color: w.color }} />
                  </div>
                  <span className="text-xs font-semibold" style={{ color: 'hsl(210, 40%, 85%)' }}>
                    {w.label}
                  </span>
                  <button
                    onClick={() => setShowInfo(showInfo === w.key ? null : w.key)}
                    className="p-0.5 rounded transition-all duration-100"
                    aria-label={`Info about ${w.label}`}
                  >
                    <Info size={11} style={{ color: 'hsl(215, 20%, 40%)' }} />
                  </button>
                </div>
                <span
                  className="font-bold font-mono text-sm"
                  style={{ color: w.color, fontVariantNumeric: 'tabular-nums' }}
                >
                  {value}%
                </span>
              </div>

              {showInfo === w.key && (
                <p
                  className="text-xs mb-2 px-2 py-1.5 rounded-lg"
                  style={{
                    background: w.accentColor,
                    border: `1px solid ${w.borderColor}`,
                    color: 'hsl(215, 20%, 60%)',
                  }}
                >
                  {w.description}
                </p>
              )}

              {/* Slider track with colored fill */}
              <div className="relative">
                <div
                  className="absolute top-1/2 left-0 h-1.5 rounded-full pointer-events-none"
                  style={{
                    width: `${pct}%`,
                    background: w.color,
                    opacity: 0.6,
                    transform: 'translateY(-50%)',
                    transition: 'width 0.1s ease',
                  }}
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={value}
                  onChange={(e) => handleChange(w.key, parseInt(e.target.value))}
                  className="slider-track relative w-full"
                  style={{ '--slider-color': w.color } as any}
                />
              </div>
            </div>
          );
        })}
      </div>

      {total !== 100 && (
        <div
          className="mt-3 px-3 py-2 rounded-xl text-xs flex items-center gap-2"
          style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#fca5a5',
          }}
        >
          <span>⚠️</span>
          <span>Weights should total 100% for optimal results. Currently at {total}%.</span>
        </div>
      )}
    </div>
  );
}