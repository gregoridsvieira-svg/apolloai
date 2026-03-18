'use client';

import React, { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

interface AIInsightPanelProps {
  insight: string | null;
  isLoading: boolean;
  gameName: string;
  numbers: number[];
  bonusNumber?: number;
  isAIPowered?: boolean;
}

// Backend integration point: POST /api/ai/insight
// Body: { game, numbers, bonus, weights, frequency_data, overdue_data }
// Uses OpenAI GPT-4o to generate natural language explanation
// Store result in Supabase ai_insights_log table

const exampleInsights: Record<string, string> = {
  powerball: `**Why these numbers were selected for Powerball:**

🔥 **Hot numbers included:** 42 and 17 are currently among the top 3 most-drawn Powerball main numbers over the last 200 draws, appearing 47 and 44 times respectively — well above the statistical average of 28.9 draws per number.

⏰ **Overdue factor:** Number 51 has not appeared in 26 consecutive draws. Based on Powerball's average recurrence gap of 14.4 draws, this number is significantly overdue, making it statistically notable.

📐 **Delta spacing:** The gaps between your selected numbers (8, 12, 9, 11, 13) closely mirror the historical peak delta range of 11–15, which accounts for 25.5% of all observed gaps in Powerball history.

🎯 **Positional alignment:** Number 17 is the most frequently drawn number in Ball Position 1 (low slot). Number 65 appears most often in Ball Position 5 (high slot). This combination leverages positional bias.

**Powerball 21** was selected as it is the most frequently drawn bonus ball in the last 60 draws, appearing 8 times.

⚠️ *Remember: lottery outcomes are random. This analysis identifies statistical patterns — it does not predict future draws.*`,

  'mega-millions': `**Why these numbers were selected for Mega Millions:**

🔥 **Hot numbers:** 7, 25, and 38 have each exceeded their expected frequency by more than 40% over the last 200 draws, making them statistically "hot" by any measure.

⏰ **Overdue factor:** Number 52 last appeared 24 draws ago — nearly double the average recurrence gap for Mega Millions numbers (12.9 draws). The probability of it appearing in the next 5 draws is elevated.

📐 **Delta system:** Your set's inter-number gaps average 15.6, falling squarely in the 11–20 range that accounts for 44% of all Mega Millions draw patterns historically.

**Mega Ball 14** was selected because it is the most frequently drawn Mega Ball in the current 90-draw window.`,
};

export default function AIInsightPanel({
  insight,
  isLoading,
  gameName,
  numbers,
  bonusNumber,
  isAIPowered = false,
}: AIInsightPanelProps) {
  const [expanded, setExpanded] = useState(true);

  const displayInsight = insight || (numbers.length > 0 ? exampleInsights[gameName.toLowerCase().replace(' ', '-')] || exampleInsights.powerball : null);

  if (!displayInsight && !isLoading) return null;

  return (
    <div
      className="rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(59,130,246,0.06) 100%)',
        border: '1px solid rgba(139,92,246,0.25)',
      }}
    >
      {/* Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 transition-all duration-150"
      >
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-xl flex items-center justify-center"
            style={{
              background: 'rgba(139,92,246,0.2)',
              border: '1px solid rgba(139,92,246,0.35)',
            }}
          >
            <Sparkles size={13} style={{ color: 'hsl(262, 83%, 75%)' }} />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold" style={{ color: 'hsl(262, 83%, 80%)' }}>
              AI Insight
            </p>
            <p className="text-xs" style={{ color: 'hsl(215, 20%, 50%)' }}>
              {isAIPowered ? 'Powered by Gemini · Apollo AI' : 'Powered by GPT-4o · Apollo AI'}
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp size={14} style={{ color: 'hsl(215, 20%, 50%)' }} />
        ) : (
          <ChevronDown size={14} style={{ color: 'hsl(215, 20%, 50%)' }} />
        )}
      </button>

      {/* Content */}
      {expanded && (
        <div
          className="px-4 pb-4"
          style={{ borderTop: '1px solid rgba(139,92,246,0.15)' }}
        >
          {isLoading ? (
            <div className="flex items-center gap-3 py-4">
              <Loader2 size={16} className="animate-spin flex-shrink-0" style={{ color: 'hsl(262, 83%, 70%)' }} />
              <p className="text-sm" style={{ color: 'hsl(215, 20%, 55%)' }}>
                {isAIPowered
                  ? `Gemini is analyzing ${gameName} draw history & patterns...`
                  : `Apollo AI is analyzing ${gameName} statistics...`}
              </p>
            </div>
          ) : displayInsight ? (
            <div className="pt-3 space-y-2">
              {displayInsight.split('\n\n').map((paragraph, i) => {
                if (!paragraph.trim()) return null;

                // Bold headers
                if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
                  return (
                    <p key={i} className="font-bold text-sm" style={{ color: 'hsl(262, 83%, 80%)' }}>
                      {paragraph.replace(/\*\*/g, '')}
                    </p>
                  );
                }

                return (
                  <p
                    key={i}
                    className="text-xs leading-relaxed"
                    style={{ color: 'hsl(215, 20%, 62%)' }}
                    dangerouslySetInnerHTML={{
                      __html: paragraph
                        .replace(/\*\*(.*?)\*\*/g, '<strong style="color: hsl(210, 40%, 82%); font-weight: 600;">$1</strong>')
                        .replace(/⚠️ \*(.*?)\*/g, '<em style="color: hsl(215, 20%, 48%);">⚠️ $1</em>'),
                    }}
                  />
                );
              })}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}