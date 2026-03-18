'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

// Backend integration point: fetch positional frequency from LotteryResultsFeed.com
// GET /api/stats/{gameId}/positional → returns most frequent number per ball position
const positionalData = [
  { position: 'Ball 1', top: 17, second: 12, third: 10, topNum: 17, color: '#60a5fa' },
  { position: 'Ball 2', top: 26, second: 23, third: 19, topNum: 26, color: '#60a5fa' },
  { position: 'Ball 3', top: 42, second: 38, third: 35, topNum: 42, color: '#60a5fa' },
  { position: 'Ball 4', top: 53, second: 49, third: 46, topNum: 53, color: '#60a5fa' },
  { position: 'Ball 5', top: 65, second: 62, third: 58, topNum: 65, color: '#60a5fa' },
  { position: 'Powerball', top: 21, second: 18, third: 14, topNum: 21, color: '#f59e0b' },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        className="px-3 py-2 rounded-xl text-xs"
        style={{
          background: 'hsl(222, 47%, 12%)',
          border: '1px solid hsl(222, 30%, 22%)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}
      >
        <p className="font-semibold mb-1.5" style={{ color: 'hsl(210, 40%, 85%)' }}>
          {label}
        </p>
        <p style={{ color: '#fcd34d' }}>Most frequent: #{payload[0]?.payload.topNum}</p>
        <p style={{ color: '#93c5fd' }}>Appearances: {payload[0]?.value} times</p>
      </div>
    );
  }
  return null;
};

export default function PositionalFrequencyChart() {
  return (
    <div className="cosmic-card p-4">
      <div className="mb-3">
        <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>
          Positional Frequency Analysis
        </h3>
        <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
          Most frequent number per ball position · last 200 draws
        </p>
      </div>

      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={positionalData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(222, 30%, 16%)"
            horizontal={true}
            vertical={false}
          />
          <XAxis
            dataKey="position"
            tick={{ fill: 'hsl(215, 20%, 45%)', fontSize: 9, fontFamily: 'DM Sans' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'hsl(215, 20%, 45%)', fontSize: 9, fontFamily: 'DM Sans' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          <Bar dataKey="top" radius={[4, 4, 0, 0]}>
            {positionalData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color}
                fillOpacity={0.75}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Top number annotations */}
      <div className="flex justify-around mt-2">
        {positionalData.map((d) => (
          <div key={d.position} className="flex flex-col items-center gap-0.5">
            <span
              className="font-bold font-mono text-xs"
              style={{ color: d.position === 'Powerball' ? '#f59e0b' : '#93c5fd' }}
            >
              {d.topNum}
            </span>
            <span className="text-xs" style={{ color: 'hsl(215, 20%, 40%)', fontSize: '0.6rem' }}>
              {d.position === 'Powerball' ? 'PB' : `P${positionalData.indexOf(d) + 1}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}