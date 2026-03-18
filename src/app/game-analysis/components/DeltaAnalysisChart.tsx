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
  ReferenceLine,
} from 'recharts';

// Delta = difference between consecutive drawn numbers
// Backend integration point: compute from draw history in Supabase
const deltaData = [
  { delta: '1–5', count: 28, pct: 14.0 },
  { delta: '6–10', count: 42, pct: 21.0 },
  { delta: '11–15', count: 51, pct: 25.5 },
  { delta: '16–20', count: 38, pct: 19.0 },
  { delta: '21–25', count: 24, pct: 12.0 },
  { delta: '26–30', count: 11, pct: 5.5 },
  { delta: '31+', count: 6, pct: 3.0 },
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
        <p className="font-semibold mb-1" style={{ color: 'hsl(215, 20%, 70%)' }}>
          Gap range: {label}
        </p>
        <p style={{ color: '#93c5fd' }}>
          Occurrences: <span className="font-bold">{payload[0]?.value}</span>
        </p>
        <p style={{ color: 'hsl(215, 20%, 55%)' }}>
          Probability: {payload[0]?.payload.pct}%
        </p>
      </div>
    );
  }
  return null;
};

export default function DeltaAnalysisChart() {
  return (
    <div className="cosmic-card p-4">
      <div className="mb-3">
        <h3 className="font-semibold text-sm" style={{ color: 'hsl(210, 40%, 90%)' }}>
          Delta System Analysis
        </h3>
        <p className="text-xs mt-0.5" style={{ color: 'hsl(215, 20%, 50%)' }}>
          Gap distribution between consecutive drawn numbers · ideal range: 6–20
        </p>
      </div>

      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={deltaData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 16%)" vertical={false} />
          <XAxis
            dataKey="delta"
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
          <ReferenceLine
            x="11–15"
            stroke="rgba(245, 158, 11, 0.5)"
            strokeDasharray="4 2"
            label={{ value: 'Peak', position: 'top', fill: 'hsl(38, 92%, 60%)', fontSize: 9 }}
          />
          <Bar dataKey="count" fill="hsl(217, 91%, 60%)" fillOpacity={0.7} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      <div
        className="mt-3 px-3 py-2 rounded-xl flex items-center gap-2 text-xs"
        style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.18)' }}
      >
        <span style={{ color: 'hsl(38, 92%, 60%)' }}>💡</span>
        <span style={{ color: 'hsl(215, 20%, 60%)' }}>
          The most common gap between consecutive numbers is{' '}
          <span style={{ color: 'hsl(38, 92%, 65%)', fontWeight: 600 }}>11–15</span>.
          The Lucky Generator uses this distribution to weight number spacing.
        </span>
      </div>
    </div>
  );
}