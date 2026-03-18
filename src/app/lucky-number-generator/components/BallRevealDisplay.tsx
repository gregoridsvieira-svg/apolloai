'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface GeneratedSet {
  mainNumbers: number[];
  bonusNumber?: number;
  bonusLabel?: string;
  confidence: number;
  gameColor: string;
  gameName: string;
}

interface BallRevealDisplayProps {
  result: GeneratedSet | null;
  isGenerating: boolean;
  onGenerate: () => void;
}

function AnimatedBall({
  number,
  delay,
  isBonus,
  gameColor,
  index,
  total,
}: {
  number: number;
  delay: number;
  isBonus: boolean;
  gameColor: string;
  index: number;
  total: number;
}) {
  const [visible, setVisible] = useState(false);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    setVisible(false);
    setSpinning(false);

    // Show spinning placeholder slightly before reveal
    const spinTimer = setTimeout(() => setSpinning(true), Math.max(0, delay - 200));
    const revealTimer = setTimeout(() => {
      setVisible(true);
      setSpinning(false);
    }, delay);

    return () => {
      clearTimeout(spinTimer);
      clearTimeout(revealTimer);
    };
  }, [delay, number]);

  const size = isBonus ? '3.5rem' : '3rem';
  const fontSize = isBonus ? '1.125rem' : '1rem';

  if (!visible && !spinning) {
    return (
      <div
        className="rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          width: size,
          height: size,
          background: 'rgba(255,255,255,0.04)',
          border: '2px dashed rgba(255,255,255,0.08)',
        }}
      />
    );
  }

  if (spinning && !visible) {
    return (
      <div
        className="rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          width: size,
          height: size,
          background: 'rgba(255,255,255,0.07)',
          border: '2px dashed rgba(255,255,255,0.18)',
          animation: 'spin-placeholder 0.25s linear infinite',
        }}
      >
        <div
          style={{
            width: '40%',
            height: '40%',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
          }}
        />
      </div>
    );
  }

  const mainStyle = {
    background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.25) 0%, transparent 60%), linear-gradient(135deg, hsl(222, 80%, 38%) 0%, hsl(222, 80%, 22%) 100%)`,
    border: '2px solid rgba(255,255,255,0.18)',
    boxShadow: '0 4px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 20px rgba(59,130,246,0.15)',
    color: '#fff',
  };

  const bonusStyle = {
    background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.35) 0%, transparent 60%), linear-gradient(135deg, ${gameColor} 0%, ${gameColor}99 100%)`,
    border: `2px solid ${gameColor}80`,
    boxShadow: `0 4px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2), 0 0 24px ${gameColor}40`,
    color: isBonus && gameColor.includes('38,') ? 'hsl(222, 47%, 6%)' : '#fff',
  };

  return (
    <div
      className="rounded-full flex items-center justify-center font-bold font-mono flex-shrink-0"
      style={{
        width: size,
        height: size,
        fontSize,
        fontVariantNumeric: 'tabular-nums',
        animation: `ball-reveal 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`,
        ...(isBonus ? bonusStyle : mainStyle),
      }}
    >
      {number}
    </div>
  );
}

function ConfidenceMeter({ score }: { score: number }) {
  const getColor = () => {
    if (score >= 75) return { bar: 'hsl(142, 71%, 50%)', text: 'hsl(142, 71%, 60%)', label: 'High Confidence' };
    if (score >= 55) return { bar: 'hsl(38, 92%, 50%)', text: 'hsl(38, 92%, 60%)', label: 'Moderate Confidence' };
    return { bar: 'hsl(0, 84%, 55%)', text: 'hsl(0, 84%, 65%)', label: 'Low Confidence' };
  };
  const c = getColor();

  return (
    <div
      className="rounded-xl p-3"
      style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium" style={{ color: 'hsl(215, 20%, 55%)' }}>
          Confidence Score
        </span>
        <span className="font-bold font-mono text-lg" style={{ color: c.text, fontVariantNumeric: 'tabular-nums' }}>
          {score}%
        </span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${score}%`, background: c.bar, boxShadow: `0 0 8px ${c.bar}60` }}
        />
      </div>
      <p className="text-xs mt-1.5 font-medium" style={{ color: c.text }}>
        {c.label}
      </p>
    </div>
  );
}

export default function BallRevealDisplay({
  result,
  isGenerating,
  onGenerate,
}: BallRevealDisplayProps) {
  const totalBalls = result
    ? result.mainNumbers.length + (result.bonusNumber !== undefined ? 1 : 0)
    : 0;

  // Stagger: 220ms per ball for a satisfying sequential reveal
  const STAGGER_MS = 220;

  return (
    <div className="cosmic-card p-4">
      <h3
        className="text-xs font-semibold uppercase tracking-wider mb-4"
        style={{ color: 'hsl(215, 20%, 45%)' }}
      >
        Generated Numbers
      </h3>

      {/* Ball Display Area */}
      <div
        className="rounded-2xl p-5 mb-4 flex flex-col items-center justify-center min-h-[140px]"
        style={{
          background: 'linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.15) 100%)',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {isGenerating ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={28} className="animate-spin" style={{ color: 'hsl(38, 92%, 55%)' }} />
            <p className="text-sm font-medium" style={{ color: 'hsl(215, 20%, 55%)' }}>
              Analyzing 200 draws...
            </p>
            {/* Placeholder ball row during generation */}
            <div className="flex items-center gap-2 mt-1 opacity-30">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-full"
                  style={{
                    width: '3rem',
                    height: '3rem',
                    background: 'rgba(255,255,255,0.06)',
                    border: '2px dashed rgba(255,255,255,0.14)',
                    animationDelay: `${i * 0.12}s`,
                    animation: 'pulse 1.2s ease-in-out infinite',
                  }}
                />
              ))}
            </div>
          </div>
        ) : result ? (
          <div className="flex flex-col items-center gap-4 w-full">
            {/* Main Balls — sequential staggered reveal */}
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {result.mainNumbers.map((num, i) => (
                <AnimatedBall
                  key={`${num}-${i}-${result.confidence}`}
                  number={num}
                  delay={i * STAGGER_MS}
                  isBonus={false}
                  gameColor={result.gameColor}
                  index={i}
                  total={totalBalls}
                />
              ))}
            </div>

            {/* Bonus Ball — revealed after all main balls */}
            {result.bonusNumber !== undefined && (
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-medium" style={{ color: 'hsl(215, 20%, 45%)' }}>
                  {result.bonusLabel || 'Bonus'}
                </span>
                <AnimatedBall
                  key={`bonus-${result.bonusNumber}-${result.confidence}`}
                  number={result.bonusNumber}
                  delay={result.mainNumbers.length * STAGGER_MS + 100}
                  isBonus={true}
                  gameColor={result.gameColor}
                  index={result.mainNumbers.length}
                  total={totalBalls}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex items-center gap-2 opacity-30">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-full"
                  style={{
                    width: '3rem',
                    height: '3rem',
                    background: 'rgba(255,255,255,0.05)',
                    border: '2px dashed rgba(255,255,255,0.12)',
                  }}
                />
              ))}
            </div>
            <p className="text-xs mt-2" style={{ color: 'hsl(215, 20%, 40%)' }}>
              Configure weights and tap Generate
            </p>
          </div>
        )}
      </div>

      {/* Confidence Meter */}
      {result && !isGenerating && (
        <div className="mb-4">
          <ConfidenceMeter score={result.confidence} />
        </div>
      )}

      {/* Generate Button */}
      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className="w-full py-3.5 rounded-2xl font-bold text-sm transition-all duration-200 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{
          background: isGenerating
            ? 'rgba(245,158,11,0.2)'
            : 'linear-gradient(135deg, hsl(38, 92%, 48%), hsl(38, 92%, 38%))',
          border: '1px solid rgba(245,158,11,0.4)',
          color: isGenerating ? 'hsl(38, 92%, 55%)' : 'hsl(222, 47%, 6%)',
          boxShadow: isGenerating ? 'none' : '0 4px 20px rgba(245,158,11,0.25)',
          fontSize: '0.9375rem',
        }}
      >
        {isGenerating ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Generating...
          </>
        ) : (
          <>
            ✨ Generate Lucky Numbers
          </>
        )}
      </button>

      {result && !isGenerating && (
        <p className="text-xs text-center mt-2" style={{ color: 'hsl(215, 20%, 40%)' }}>
          Tap again to regenerate with same weights
        </p>
      )}
    </div>
  );
}