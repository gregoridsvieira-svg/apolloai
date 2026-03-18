'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface GameOption {
  id: string;
  name: string;
  short: string;
  mainPool: number;
  bonusPool?: number;
  bonusLabel?: string;
  ballCount: number;
  color: string;
  hasModes: boolean;
  modes?: string[];
}

export const GAMES: GameOption[] = [
  {
    id: 'powerball',
    name: 'Powerball',
    short: 'PB',
    mainPool: 69,
    bonusPool: 26,
    bonusLabel: 'Powerball',
    ballCount: 5,
    color: 'hsl(0, 84%, 65%)',
    hasModes: false,
  },
  {
    id: 'mega-millions',
    name: 'Mega Millions',
    short: 'MM',
    mainPool: 70,
    bonusPool: 25,
    bonusLabel: 'Mega Ball',
    ballCount: 5,
    color: 'hsl(217, 91%, 65%)',
    hasModes: false,
  },
  {
    id: 'cash4life',
    name: 'Cash4Life',
    short: 'C4L',
    mainPool: 60,
    bonusPool: 4,
    bonusLabel: 'Cash Ball',
    ballCount: 5,
    color: 'hsl(142, 71%, 55%)',
    hasModes: false,
  },
  {
    id: 'lucky-for-life',
    name: 'Lucky for Life',
    short: 'LFL',
    mainPool: 48,
    bonusPool: 18,
    bonusLabel: 'Lucky Ball',
    ballCount: 5,
    color: 'hsl(262, 83%, 65%)',
    hasModes: false,
  },
  {
    id: 'pick3',
    name: 'Pick 3',
    short: 'P3',
    mainPool: 9,
    ballCount: 3,
    color: 'hsl(38, 92%, 60%)',
    hasModes: true,
    modes: ['Straight', 'Box', 'Straight/Box', 'Combo', 'Front Pair', 'Back Pair'],
  },
  {
    id: 'pick4',
    name: 'Pick 4',
    short: 'P4',
    mainPool: 9,
    ballCount: 4,
    color: 'hsl(38, 92%, 60%)',
    hasModes: true,
    modes: ['Straight', 'Box', 'Straight/Box', 'Combo', '24-Way Box', '12-Way Box'],
  },
];

interface GameModeSelectorProps {
  selectedGame: GameOption;
  selectedMode: string;
  onGameChange: (game: GameOption) => void;
  onModeChange: (mode: string) => void;
}

export default function GameModeSelector({
  selectedGame,
  selectedMode,
  onGameChange,
  onModeChange,
}: GameModeSelectorProps) {
  const [gameOpen, setGameOpen] = React.useState(false);

  return (
    <div className="cosmic-card p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'hsl(215, 20%, 45%)' }}>
        Select Game
      </h3>

      {/* Game Selector */}
      <div className="relative mb-4">
        <button
          onClick={() => setGameOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-150 active:scale-[0.98]"
          style={{
            background: 'hsl(222, 47%, 12%)',
            border: `1px solid ${selectedGame.color}40`,
            boxShadow: `0 0 16px ${selectedGame.color}15`,
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedGame.color, boxShadow: `0 0 8px ${selectedGame.color}` }}
            />
            <span className="font-bold text-sm" style={{ color: 'hsl(210, 40%, 92%)' }}>
              {selectedGame.name}
            </span>
            <span
              className="text-xs px-1.5 py-0.5 rounded font-mono"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'hsl(215, 20%, 55%)' }}
            >
              {selectedGame.short}
            </span>
          </div>
          <ChevronDown
            size={16}
            style={{
              color: 'hsl(215, 20%, 50%)',
              transform: gameOpen ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s ease',
            }}
          />
        </button>

        {gameOpen && (
          <div
            className="absolute top-full left-0 right-0 mt-1 rounded-xl overflow-hidden z-30"
            style={{
              background: 'hsl(222, 47%, 11%)',
              border: '1px solid hsl(222, 30%, 22%)',
              boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
            }}
          >
            {GAMES.map((game) => (
              <button
                key={game.id}
                onClick={() => {
                  onGameChange(game);
                  if (game.hasModes && game.modes) onModeChange(game.modes[0]);
                  setGameOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-100"
                style={{
                  background:
                    selectedGame.id === game.id ? 'rgba(255,255,255,0.06)' : 'transparent',
                  borderBottom: '1px solid hsl(222, 30%, 15%)',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: game.color }}
                />
                <span
                  className="text-sm font-medium flex-1"
                  style={{
                    color:
                      selectedGame.id === game.id
                        ? 'hsl(210, 40%, 92%)'
                        : 'hsl(215, 20%, 65%)',
                  }}
                >
                  {game.name}
                </span>
                <div className="flex items-center gap-2 text-xs" style={{ color: 'hsl(215, 20%, 45%)' }}>
                  <span className="font-mono">{game.ballCount} balls</span>
                  <span>·</span>
                  <span className="font-mono">1–{game.mainPool}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Play Mode Selector (Pick 3/4 only) */}
      {selectedGame.hasModes && selectedGame.modes && (
        <div>
          <h3
            className="text-xs font-semibold uppercase tracking-wider mb-2"
            style={{ color: 'hsl(215, 20%, 45%)' }}
          >
            Play Mode
          </h3>
          <div className="grid grid-cols-3 gap-1.5">
            {selectedGame.modes.map((mode) => (
              <button
                key={mode}
                onClick={() => onModeChange(mode)}
                className="px-2 py-2 rounded-xl text-xs font-semibold text-center transition-all duration-150 active:scale-95"
                style={{
                  background:
                    selectedMode === mode
                      ? 'rgba(245,158,11,0.18)'
                      : 'rgba(255,255,255,0.04)',
                  border:
                    selectedMode === mode
                      ? '1px solid rgba(245,158,11,0.4)'
                      : '1px solid rgba(255,255,255,0.08)',
                  color:
                    selectedMode === mode ? 'hsl(38, 92%, 65%)' : 'hsl(215, 20%, 55%)',
                }}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Mode explanation */}
          <div
            className="mt-2 px-3 py-2 rounded-xl text-xs"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            {selectedMode === 'Straight' && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>Straight:</span> Exact order match.
                Highest prize, lowest odds.
              </span>
            )}
            {selectedMode === 'Box' && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>Box:</span> Any order match. Lower
                prize, better odds.
              </span>
            )}
            {selectedMode === 'Straight/Box' && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>Straight/Box:</span> Split wager — win
                straight or box prize.
              </span>
            )}
            {selectedMode === 'Combo' && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>Combo:</span> Covers all straight
                combinations — costs more, max coverage.
              </span>
            )}
            {(selectedMode === 'Front Pair' || selectedMode === 'Back Pair') && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>{selectedMode}:</span> Match only the
                first/last 2 digits in exact order.
              </span>
            )}
            {(selectedMode === '24-Way Box' || selectedMode === '12-Way Box') && (
              <span style={{ color: 'hsl(215, 20%, 55%)' }}>
                <span style={{ color: 'hsl(38, 92%, 60%)' }}>{selectedMode}:</span> All 4 digits
                different — covers all permutations.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}