'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import GameSelector from './components/GameSelector';
import NumberFrequencyHeatmap from './components/NumberFrequencyHeatmap';
import HotColdList from './components/HotColdList';
import PositionalFrequencyChart from './components/PositionalFrequencyChart';
import DrawHistoryTable from './components/DrawHistoryTable';
import JackpotHistoryChart from './components/JackpotHistoryChart';
import DeltaAnalysisChart from './components/DeltaAnalysisChart';
import Link from 'next/link';
import { Sparkles, Info } from 'lucide-react';

const gameMetaMap: Record<string, { name: string; pool: string; bonus: string; bonusPool: string; odds: string; color: string }> = {
  powerball: {
    name: 'Powerball',
    pool: '1–69',
    bonus: 'Powerball',
    bonusPool: '1–26',
    odds: '1 in 292,201,338',
    color: 'hsl(0, 84%, 65%)',
  },
  'mega-millions': {
    name: 'Mega Millions',
    pool: '1–70',
    bonus: 'Mega Ball',
    bonusPool: '1–25',
    odds: '1 in 302,575,350',
    color: 'hsl(217, 91%, 65%)',
  },
  cash4life: {
    name: 'Cash4Life',
    pool: '1–60',
    bonus: 'Cash Ball',
    bonusPool: '1–4',
    odds: '1 in 21,846,048',
    color: 'hsl(142, 71%, 55%)',
  },
  'lucky-for-life': {
    name: 'Lucky for Life',
    pool: '1–48',
    bonus: 'Lucky Ball',
    bonusPool: '1–18',
    odds: '1 in 30,821,472',
    color: 'hsl(262, 83%, 65%)',
  },
  pick3: {
    name: 'Pick 3',
    pool: '0–9 (3 digits)',
    bonus: '—',
    bonusPool: '—',
    odds: '1 in 1,000 (Straight)',
    color: 'hsl(38, 92%, 60%)',
  },
  pick4: {
    name: 'Pick 4',
    pool: '0–9 (4 digits)',
    bonus: '—',
    bonusPool: '—',
    odds: '1 in 10,000 (Straight)',
    color: 'hsl(38, 92%, 60%)',
  },
};

function GameAnalysisContent() {
  const searchParams = useSearchParams();
  const initialGame = searchParams.get('game') || 'powerball';
  const [selectedGame, setSelectedGame] = useState(initialGame);

  const meta = gameMetaMap[selectedGame] || gameMetaMap.powerball;

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="px-4 pt-5 pb-4">
          <h1 className="font-bold text-2xl" style={{ color: 'hsl(210, 40%, 95%)' }}>
            Game Analysis
          </h1>
          <p className="text-sm mt-1" style={{ color: 'hsl(215, 20%, 50%)' }}>
            Statistical deep-dive · Updated after each draw
          </p>
        </div>

        {/* Game Selector */}
        <div className="px-4 mb-4">
          <GameSelector selectedGame={selectedGame} onSelect={setSelectedGame} />
        </div>

        {/* Game Meta Info */}
        <div className="px-4 mb-4">
          <div
            className="rounded-2xl p-4"
            style={{
              background: `linear-gradient(135deg, ${meta.color}18 0%, ${meta.color}08 100%)`,
              border: `1px solid ${meta.color}30`,
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: meta.color, boxShadow: `0 0 8px ${meta.color}` }}
              />
              <span className="font-bold text-base" style={{ color: 'hsl(210, 40%, 95%)' }}>
                {meta.name}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <p style={{ color: 'hsl(215, 20%, 50%)' }}>Main pool</p>
                <p className="font-semibold font-mono mt-0.5" style={{ color: 'hsl(210, 40%, 85%)' }}>
                  {meta.pool}
                </p>
              </div>
              <div>
                <p style={{ color: 'hsl(215, 20%, 50%)' }}>Bonus ball</p>
                <p className="font-semibold font-mono mt-0.5" style={{ color: meta.color }}>
                  {meta.bonusPool}
                </p>
              </div>
              <div>
                <p style={{ color: 'hsl(215, 20%, 50%)' }}>Jackpot odds</p>
                <p className="font-semibold font-mono mt-0.5" style={{ color: 'hsl(210, 40%, 80%)' }}>
                  {meta.odds}
                </p>
              </div>
              <div>
                <p style={{ color: 'hsl(215, 20%, 50%)' }}>Draws analyzed</p>
                <p className="font-semibold font-mono mt-0.5" style={{ color: 'hsl(210, 40%, 85%)' }}>
                  200 draws
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Frequency Heatmap */}
        <div className="px-4 mb-4">
          <NumberFrequencyHeatmap gameId={selectedGame} />
        </div>

        {/* Hot / Cold / Overdue Rankings */}
        <div className="px-4 mb-4">
          <HotColdList gameId={selectedGame} />
        </div>

        {/* Positional + Delta charts side by side on larger screens */}
        <div className="px-4 mb-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PositionalFrequencyChart />
          <DeltaAnalysisChart />
        </div>

        {/* Jackpot History Chart */}
        <div className="px-4 mb-4">
          <JackpotHistoryChart gameId={selectedGame} />
        </div>

        {/* Draw History Table */}
        <div className="px-4 mb-4">
          <DrawHistoryTable />
        </div>

        {/* AI Insight Prompt Banner */}
        <div className="px-4 mb-4">
          <div
            className="rounded-2xl p-4 flex items-start gap-3"
            style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(245,158,11,0.04) 100%)',
              border: '1px solid rgba(245,158,11,0.25)',
            }}
          >
            <Info size={16} className="flex-shrink-0 mt-0.5" style={{ color: 'hsl(38, 92%, 60%)' }} />
            <div className="flex-1">
              <p className="text-sm font-semibold mb-1" style={{ color: 'hsl(38, 92%, 65%)' }}>
                Ready to generate numbers for {meta.name}?
              </p>
              <p className="text-xs mb-3" style={{ color: 'hsl(215, 20%, 55%)' }}>
                Use this statistical analysis to power the AI Lucky Generator — it uses frequency,
                overdue, positional, and delta data to recommend your best combinations.
              </p>
              <Link
                href={`/lucky-number-generator?game=${selectedGame}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, hsl(38, 92%, 45%), hsl(38, 92%, 38%))',
                  border: '1px solid rgba(245,158,11,0.4)',
                  color: 'hsl(222, 47%, 6%)',
                  boxShadow: '0 4px 16px rgba(245,158,11,0.2)',
                }}
              >
                <Sparkles size={14} />
                Generate Lucky Numbers
              </Link>
            </div>
          </div>
        </div>

        {/* Responsible gambling disclaimer */}
        <div className="px-4 mb-6">
          <p className="text-xs text-center" style={{ color: 'hsl(215, 20%, 35%)' }}>
            Statistical analysis is for informational purposes only. Lottery outcomes are random.{' '}
            <a
              href="https://www.ncpgambling.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
              style={{ color: 'hsl(215, 20%, 45%)' }}
            >
              Problem gambling help: 1-800-GAMBLER
            </a>
          </p>
        </div>
      </div>
    </AppLayout>
  );
}

export default function GameAnalysisPage() {
  return (
    <Suspense fallback={
      <AppLayout>
        <div className="px-4 pt-8 space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-32 w-full rounded-2xl" />
          ))}
        </div>
      </AppLayout>
    }>
      <GameAnalysisContent />
    </Suspense>
  );
}