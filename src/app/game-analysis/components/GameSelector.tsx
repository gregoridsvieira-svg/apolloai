'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const games = [
  { id: 'powerball',              name: 'Powerball',            short: 'PB',  color: 'hsl(0, 84%, 65%)'   },
  { id: 'mega-millions',          name: 'Mega Millions',        short: 'MM',  color: 'hsl(217, 91%, 65%)' },
  { id: 'millionaire-for-life',   name: 'Millionaire for Life', short: 'MFL', color: 'hsl(142, 71%, 55%)' },
  { id: 'pick3',                  name: 'Pick 3',               short: 'P3',  color: 'hsl(38, 92%, 60%)'  },
  { id: 'pick4',                  name: 'Pick 4',               short: 'P4',  color: 'hsl(38, 92%, 60%)'  },
];

interface GameSelectorProps {
  selectedGame: string;
  onSelect: (id: string) => void;
}

export default function GameSelector({ selectedGame, onSelect }: GameSelectorProps) {
  const [open, setOpen] = React.useState(false);
  const current = games.find((g) => g.id === selectedGame) || games[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-150 active:scale-[0.98]"
        style={{
          background: 'hsl(222, 47%, 12%)',
          border: '1px solid hsl(222, 30%, 22%)',
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: current.color, boxShadow: `0 0 8px ${current.color}` }}
          />
          <span className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 92%)' }}>
            {current.name}
          </span>
          <span
            className="text-xs px-1.5 py-0.5 rounded font-mono"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'hsl(215, 20%, 55%)' }}
          >
            {current.short}
          </span>
        </div>
        <ChevronDown
          size={16}
          style={{
            color: 'hsl(215, 20%, 50%)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s ease',
          }}
        />
      </button>

      {open && (
        <div
          className="absolute top-full left-0 right-0 mt-1 rounded-xl overflow-hidden z-30"
          style={{
            background: 'hsl(222, 47%, 12%)',
            border: '1px solid hsl(222, 30%, 22%)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
          }}
        >
          {games.map((game) => (
            <button
              key={game.id}
              onClick={() => { onSelect(game.id); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-100"
              style={{
                background: selectedGame === game.id ? 'rgba(255,255,255,0.06)' : 'transparent',
                borderBottom: '1px solid hsl(222, 30%, 16%)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: game.color }}
              />
              <span
                className="text-sm font-medium"
                style={{ color: selectedGame === game.id ? 'hsl(210, 40%, 92%)' : 'hsl(215, 20%, 65%)' }}
              >
                {game.name}
              </span>
              <span className="ml-auto text-xs font-mono" style={{ color: 'hsl(215, 20%, 45%)' }}>
                {game.short}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}