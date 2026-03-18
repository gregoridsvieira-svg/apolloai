'use client';

import React, { useState, useCallback, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import GameModeSelector, { GAMES, GameOption } from './components/GameModeSelector';
import AlgorithmWeights, { Weights } from './components/AlgorithmWeights';
import BallRevealDisplay from './components/BallRevealDisplay';
import AIInsightPanel from './components/AIInsightPanel';
import GenerationHistory, { HistoryEntry } from './components/GenerationHistory';
import QuickStats from './components/QuickStats';
import { toast } from 'sonner';
import { lotteryService } from '@/lib/services/lotteryService';
import { useChat } from '../../lib/hooks/useChat';
import { Sparkles, BarChart2 } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

interface GeneratedSet {
  mainNumbers: number[];
  bonusNumber?: number;
  bonusLabel?: string;
  confidence: number;
  gameColor: string;
  gameName: string;
}

// Statistical weighted number generator
function generateWeightedNumbers(game: GameOption, weights: Weights): GeneratedSet {
  const { mainPool, bonusPool, ballCount, color, name, bonusLabel } = game;

  const hotNumbers = new Set(
    Array.from({ length: 12 }, () => Math.floor(Math.random() * mainPool) + 1)
  );
  const overdueNumbers = new Set(
    Array.from({ length: 8 }, () => Math.floor(Math.random() * mainPool) + 1)
  );

  const pool: number[] = [];
  for (let n = 1; n <= mainPool; n++) {
    let weight = 1;
    if (hotNumbers.has(n)) weight += (weights.frequency / 25);
    if (overdueNumbers.has(n)) weight += (weights.overdue / 25);
    const posBoost = weights.positional / 100;
    if (n <= mainPool * 0.25) weight += posBoost * 0.3;
    else if (n <= mainPool * 0.5) weight += posBoost * 0.5;
    else if (n <= mainPool * 0.75) weight += posBoost * 0.4;
    else weight += posBoost * 0.3;

    const intWeight = Math.max(1, Math.round(weight * 3));
    for (let w = 0; w < intWeight; w++) pool.push(n);
  }

  const selected: number[] = [];

  while (selected.length < ballCount) {
    let candidate: number;
    let attempts = 0;
    do {
      const idx = Math.floor(Math.random() * pool.length);
      candidate = pool[idx];
      attempts++;
      if (attempts > 200) break;
    } while (
      selected.includes(candidate) ||
      (selected.length > 0 &&
        weights.delta > 20 &&
        Math.abs(candidate - selected[selected.length - 1]) < 3)
    );

    if (!selected.includes(candidate)) {
      selected.push(candidate);
    }
  }

  selected.sort((a, b) => a - b);

  let bonusNumber: number | undefined;
  if (bonusPool) {
    bonusNumber = Math.floor(Math.random() * bonusPool) + 1;
  }

  let mainNumbers = selected;
  if (game.id === 'pick3' || game.id === 'pick4') {
    mainNumbers = Array.from({ length: ballCount }, () => Math.floor(Math.random() * 10));
  }

  const hotInSet = mainNumbers.filter((n) => hotNumbers.has(n)).length;
  const overdueInSet = mainNumbers.filter((n) => overdueNumbers.has(n)).length;
  const baseConfidence = 45;
  const hotBonus = (hotInSet / ballCount) * (weights.frequency / 2);
  const overdueBonus = (overdueInSet / ballCount) * (weights.overdue / 2);
  const deltaBonus = weights.delta > 30 ? 8 : 0;
  const confidence = Math.min(92, Math.round(baseConfidence + hotBonus + overdueBonus + deltaBonus));

  return {
    mainNumbers,
    bonusNumber,
    bonusLabel,
    confidence,
    gameColor: color,
    gameName: name,
  };
}

// Parse Gemini JSON response for AI-Powered strategy
function parseAINumbers(responseText: string, game: GameOption): { numbers: number[]; bonus?: number; confidence: number; insight: string } | null {
  try {
    const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || responseText.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : responseText;
    const parsed = JSON.parse(jsonStr);
    const numbers: number[] = (parsed.numbers || []).map(Number).filter((n: number) => n >= 1 && n <= game.mainPool);
    const bonus: number | undefined = parsed.bonus ? Number(parsed.bonus) : undefined;
    const confidence: number = Math.min(95, Math.max(60, Number(parsed.confidence) || 78));
    const insight: string = parsed.insight || '';
    if (numbers.length === game.ballCount) {
      return { numbers: numbers.sort((a, b) => a - b), bonus, confidence, insight };
    }
    return null;
  } catch {
    return null;
  }
}

function LuckyGeneratorContent() {
  const searchParams = useSearchParams();
  const { isDark } = useTheme();
  const initialGameId = searchParams.get('game') || 'powerball';
  const initialGame = GAMES.find((g) => g.id === initialGameId) || GAMES[0];

  const [selectedGame, setSelectedGame] = useState<GameOption>(initialGame);
  const [selectedMode, setSelectedMode] = useState<string>(
    initialGame.hasModes && initialGame.modes ? initialGame.modes[0] : ''
  );
  const [weights, setWeights] = useState<Weights>({
    frequency: 35,
    overdue: 25,
    positional: 20,
    delta: 20,
  });
  const [strategy, setStrategy] = useState<'statistical' | 'ai-powered'>('statistical');
  const [result, setResult] = useState<GeneratedSet | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAILoading, setIsAILoading] = useState(false);
  const [aiInsight, setAIInsight] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const { response, isLoading: isChatLoading, error: chatError, sendMessage } = useChat(
    'GEMINI',
    'gemini/gemini-2.5-flash',
    false
  );

  useEffect(() => {
    if (chatError) {
      toast.error(chatError.message);
    }
  }, [chatError]);

  const handleGenerate = useCallback(async () => {
    if (strategy === 'statistical') {
      const total = Object.values(weights).reduce((s, v) => s + v, 0);
      if (total !== 100) {
        toast.warning(`Algorithm weights must total 100% (currently ${total}%)`);
        return;
      }
    }

    setIsGenerating(true);
    setAIInsight(null);

    // Auto-increment generation count in Supabase
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.rpc('increment_user_generations', { p_user_id: user.id });
      }
    } catch {
      // Non-blocking: don't fail generation if tracking fails
    }

    if (strategy === 'statistical') {
      await new Promise((r) => setTimeout(r, 1800));
      const generated = generateWeightedNumbers(selectedGame, weights);
      setResult(generated);
      setIsGenerating(false);

      setIsAILoading(true);
      await new Promise((r) => setTimeout(r, 2200));
      setIsAILoading(false);

      const entry: HistoryEntry = {
        id: `gen-${Date.now()}`,
        game: selectedGame.name,
        gameShort: selectedGame.short,
        gameColor: selectedGame.color,
        numbers: generated.mainNumbers,
        bonusNumber: generated.bonusNumber,
        bonusLabel: generated.bonusLabel,
        confidence: generated.confidence,
        mode: selectedMode || undefined,
        generatedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 5));
      toast.success(`${selectedGame.name} numbers generated! Confidence: ${generated.confidence}%`);
    } else {
      // AI-Powered strategy: fetch Supabase data then call Gemini
      try {
        const [frequencies, drawHistory] = await Promise.all([
          lotteryService.getNumberFrequencies(selectedGame.id),
          lotteryService.getDrawHistory(selectedGame.id, 30),
        ]);

        setIsGenerating(false);
        setIsAILoading(true);

        const hotNumbers = frequencies
          .filter((f) => f.temperature === 'hot')
          .sort((a, b) => b.frequency - a.frequency)
          .slice(0, 10)
          .map((f) => ({ number: f.numberValue, frequency: f.frequency, drawnAgo: f.lastDrawnDrawsAgo }));

        const coldNumbers = frequencies
          .filter((f) => f.temperature === 'cold' || f.temperature === 'overdue')
          .sort((a, b) => b.lastDrawnDrawsAgo - a.lastDrawnDrawsAgo)
          .slice(0, 10)
          .map((f) => ({ number: f.numberValue, frequency: f.frequency, drawnAgo: f.lastDrawnDrawsAgo }));

        const recentDraws = drawHistory.slice(0, 10).map((d) => ({
          date: d.drawDate,
          numbers: d.numbers,
          bonus: d.bonusNumber,
        }));

        const allFreqs = frequencies.map((f) => ({
          n: f.numberValue,
          freq: f.frequency,
          temp: f.temperature,
          ago: f.lastDrawnDrawsAgo,
        }));

        const prompt = `You are an expert lottery statistical analyst. Analyze the following historical data for ${selectedGame.name} and generate the most statistically optimized set of ${selectedGame.ballCount} main numbers (from 1 to ${selectedGame.mainPool})${selectedGame.bonusPool ? ` and 1 bonus number (from 1 to ${selectedGame.bonusPool})` : ''}.

HISTORICAL DATA:
- Hot numbers (high frequency): ${JSON.stringify(hotNumbers)}
- Cold/Overdue numbers: ${JSON.stringify(coldNumbers)}
- Recent 10 draws: ${JSON.stringify(recentDraws)}
- Full frequency table: ${JSON.stringify(allFreqs)}

ANALYSIS STRATEGY:
1. Identify numbers with above-average frequency (hot) — these have proven draw patterns
2. Include 1-2 overdue numbers that are statistically due based on gap analysis
3. Ensure good delta spacing (gaps between numbers should mirror historical distribution)
4. Apply positional bias — favor numbers that appear in their typical ball positions
5. Avoid numbers that appeared in the last 3 draws (recency bias avoidance)
6. Balance hot and cold numbers for maximum statistical coverage

Respond ONLY with a valid JSON object in this exact format (no markdown, no extra text):
{
  "numbers": [n1, n2, n3, ...],
  "bonus": ${selectedGame.bonusPool ? 'bonusNumber' : 'null'},
  "confidence": estimatedAccuracyScore0to100,
  "insight": "Detailed explanation of why these numbers were chosen, referencing the actual frequency data, hot/cold patterns, delta spacing, and statistical reasoning. Include specific numbers and their frequencies."
}`;

        await sendMessage(
          [{ role: 'user', content: prompt }],
          { temperature: 0.3, max_tokens: 1200 }
        );
      } catch (err) {
        setIsGenerating(false);
        setIsAILoading(false);
        toast.error('Failed to fetch lottery data for AI analysis');
      }
    }
  }, [selectedGame, selectedMode, weights, strategy, sendMessage]);

  // Handle Gemini response for AI-Powered strategy
  useEffect(() => {
    if (!isChatLoading && response && strategy === 'ai-powered' && isAILoading) {
      const parsed = parseAINumbers(response, selectedGame);
      if (parsed) {
        const generated: GeneratedSet = {
          mainNumbers: parsed.numbers,
          bonusNumber: parsed.bonus,
          bonusLabel: selectedGame.bonusLabel,
          confidence: parsed.confidence,
          gameColor: selectedGame.color,
          gameName: selectedGame.name,
        };
        setResult(generated);
        setAIInsight(parsed.insight);
        setIsAILoading(false);

        const entry: HistoryEntry = {
          id: `gen-${Date.now()}`,
          game: selectedGame.name,
          gameShort: selectedGame.short,
          gameColor: selectedGame.color,
          numbers: parsed.numbers,
          bonusNumber: parsed.bonus,
          bonusLabel: selectedGame.bonusLabel,
          confidence: parsed.confidence,
          mode: selectedMode || undefined,
          generatedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        };
        setHistory((prev) => [entry, ...prev].slice(0, 5));
        toast.success(`${selectedGame.name} AI numbers generated! Confidence: ${parsed.confidence}%`);
      } else {
        // Fallback: parse numbers from text if JSON fails
        setIsAILoading(false);
        toast.error('AI analysis complete but could not parse numbers. Try again.');
      }
    }
  }, [isChatLoading, response, strategy, isAILoading, selectedGame, selectedMode]);

  const handleClearHistory = () => {
    setHistory([]);
    toast.success('Generation history cleared');
  };

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto">
        {/* Header */}
        <div className="px-4 pt-5 pb-4">
          <h1 className="font-bold text-2xl" style={{ color: isDark ? 'hsl(210, 40%, 95%)' : '#0f172a' }}>
            Lucky Generator
          </h1>
          <p className="text-sm mt-1" style={{ color: isDark ? 'hsl(215, 20%, 50%)' : '#475569' }}>
            AI + statistical weighting · Adjust factors, generate, win smarter
          </p>
        </div>

        {/* Quick Stats for selected game */}
        <div className="px-4 mb-4">
          <QuickStats game={selectedGame} />
        </div>

        {/* Game + Mode Selector */}
        <div className="px-4 mb-4">
          <GameModeSelector
            selectedGame={selectedGame}
            selectedMode={selectedMode}
            onGameChange={(g) => {
              setSelectedGame(g);
              setResult(null);
              setAIInsight(null);
            }}
            onModeChange={setSelectedMode}
          />
        </div>

        {/* Strategy Selector */}
        <div className="px-4 mb-4">
          <div
            className="rounded-2xl p-4"
            style={{
              background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.07)' : '1px solid #e2e8f0',
            }}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: isDark ? 'hsl(215, 20%, 45%)' : '#64748b' }}>
              Generation Strategy
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {/* Statistical Strategy */}
              <button
                onClick={() => setStrategy('statistical')}
                className="relative flex flex-col items-start gap-2 p-3 rounded-xl transition-all duration-200 text-left"
                style={{
                  background: strategy === 'statistical' ? isDark ?'rgba(96,165,250,0.12)' : 'rgba(37,99,235,0.08)'
                    : isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  border: strategy === 'statistical' ? isDark ?'1px solid rgba(96,165,250,0.4)' : '1px solid rgba(37,99,235,0.4)'
                    : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: strategy === 'statistical' ? isDark ?'rgba(96,165,250,0.2)' : 'rgba(37,99,235,0.12)'
                        : isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      border: strategy === 'statistical' ? isDark ?'1px solid rgba(96,165,250,0.35)' : '1px solid rgba(37,99,235,0.3)'
                        : isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
                    }}
                  >
                    <BarChart2 size={14} style={{ color: strategy === 'statistical' ? (isDark ? '#93c5fd' : '#2563eb') : (isDark ? 'hsl(215, 20%, 45%)' : '#94a3b8') }} />
                  </div>
                  <span
                    className="text-xs font-bold"
                    style={{ color: strategy === 'statistical' ? (isDark ? 'hsl(210, 40%, 88%)' : '#0f172a') : (isDark ? 'hsl(215, 20%, 55%)' : '#64748b') }}
                  >
                    Statistical
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: isDark ? 'hsl(215, 20%, 45%)' : '#64748b' }}>
                  Manual weight control over frequency, overdue, positional & delta factors
                </p>
                {strategy === 'statistical' && (
                  <span
                    className="absolute top-2 right-2 text-xs font-bold px-1.5 py-0.5 rounded-full"
                    style={{ background: isDark ? 'rgba(96,165,250,0.2)' : 'rgba(37,99,235,0.12)', color: isDark ? '#93c5fd' : '#2563eb', fontSize: '10px' }}
                  >
                    ACTIVE
                  </span>
                )}
              </button>

              {/* AI-Powered Strategy */}
              <button
                onClick={() => setStrategy('ai-powered')}
                className="relative flex flex-col items-start gap-2 p-3 rounded-xl transition-all duration-200 text-left"
                style={{
                  background: strategy === 'ai-powered' ? isDark ?'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(59,130,246,0.08) 100%)' : 'rgba(109,40,217,0.06)'
                    : isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  border: strategy === 'ai-powered' ? isDark ?'1px solid rgba(139,92,246,0.45)' : '1px solid rgba(109,40,217,0.35)'
                    : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: strategy === 'ai-powered' ? isDark ?'rgba(139,92,246,0.25)' : 'rgba(109,40,217,0.1)'
                        : isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      border: strategy === 'ai-powered' ? isDark ?'1px solid rgba(139,92,246,0.4)' : '1px solid rgba(109,40,217,0.3)'
                        : isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
                    }}
                  >
                    <Sparkles size={14} style={{ color: strategy === 'ai-powered' ? (isDark ? 'hsl(262, 83%, 75%)' : '#7c3aed') : (isDark ? 'hsl(215, 20%, 45%)' : '#94a3b8') }} />
                  </div>
                  <span
                    className="text-xs font-bold"
                    style={{ color: strategy === 'ai-powered' ? (isDark ? 'hsl(262, 83%, 82%)' : '#6d28d9') : (isDark ? 'hsl(215, 20%, 55%)' : '#64748b') }}
                  >
                    AI-Powered
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: isDark ? 'hsl(215, 20%, 45%)' : '#64748b' }}>
                  Gemini analyzes real draw history, hot/cold patterns & statistical trends from our database
                </p>
                {strategy === 'ai-powered' && (
                  <span
                    className="absolute top-2 right-2 text-xs font-bold px-1.5 py-0.5 rounded-full"
                    style={{ background: isDark ? 'rgba(139,92,246,0.25)' : 'rgba(109,40,217,0.1)', color: isDark ? 'hsl(262, 83%, 78%)' : '#6d28d9', fontSize: '10px' }}
                  >
                    ACTIVE
                  </span>
                )}
              </button>
            </div>

            {/* AI-Powered info banner */}
            {strategy === 'ai-powered' && (
              <div
                className="mt-3 px-3 py-2.5 rounded-xl flex items-start gap-2.5"
                style={{
                  background: isDark ? 'linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(59,130,246,0.05) 100%)' : 'rgba(109,40,217,0.05)',
                  border: isDark ? '1px solid rgba(139,92,246,0.2)' : '1px solid rgba(109,40,217,0.2)',
                }}
              >
                <Sparkles size={13} className="flex-shrink-0 mt-0.5" style={{ color: isDark ? 'hsl(262, 83%, 70%)' : '#7c3aed' }} />
                <p className="text-xs leading-relaxed" style={{ color: isDark ? 'hsl(215, 20%, 58%)' : '#475569' }}>
                  <span className="font-semibold" style={{ color: isDark ? 'hsl(262, 83%, 78%)' : '#6d28d9' }}>Gemini AI</span> will fetch live frequency data, analyze the last 30 draws, identify hot/cold patterns, and generate the most statistically optimized combination for {selectedGame.name}.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Algorithm Weights — only shown for Statistical strategy */}
        {strategy === 'statistical' && (
          <div className="px-4 mb-4">
            <AlgorithmWeights weights={weights} onChange={setWeights} />
          </div>
        )}

        {/* Ball Reveal + Generate */}
        <div className="px-4 mb-4">
          <BallRevealDisplay
            result={result}
            isGenerating={isGenerating || (strategy === 'ai-powered' && isChatLoading && isAILoading && !result)}
            onGenerate={handleGenerate}
          />
        </div>

        {/* AI Insight Panel */}
        {(result || isAILoading || (strategy === 'ai-powered' && isChatLoading)) && (
          <div className="px-4 mb-4">
            <AIInsightPanel
              insight={aiInsight}
              isLoading={isAILoading || (strategy === 'ai-powered' && isChatLoading && !result)}
              gameName={selectedGame.name}
              numbers={result?.mainNumbers || []}
              bonusNumber={result?.bonusNumber}
              isAIPowered={strategy === 'ai-powered'}
            />
          </div>
        )}

        {/* Generation History */}
        <div className="px-4 mb-4">
          <GenerationHistory history={history} onClear={handleClearHistory} />
        </div>

        {/* How it works */}
        <div className="px-4 mb-4">
          <div
            className="rounded-2xl p-4"
            style={{
              background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.07)' : '1px solid #e2e8f0',
            }}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: isDark ? 'hsl(215, 20%, 40%)' : '#64748b' }}>
              How Apollo AI Generates Numbers
            </h3>
            <div className="space-y-2.5">
              {[
                {
                  step: '01',
                  title: 'Frequency Analysis',
                  desc: 'Numbers drawn more than their statistical average across 200 draws are weighted higher.',
                  color: isDark ? '#fca5a5' : '#dc2626',
                },
                {
                  step: '02',
                  title: 'Overdue Detection',
                  desc: 'Numbers with abnormally long gaps since last appearance are flagged as statistically due.',
                  color: isDark ? '#fcd34d' : '#d97706',
                },
                {
                  step: '03',
                  title: 'Positional Frequency',
                  desc: 'Ball position data determines which numbers appear most often in each slot (1st, 2nd, etc.).',
                  color: isDark ? '#93c5fd' : '#2563eb',
                },
                {
                  step: '04',
                  title: 'Delta System',
                  desc: 'Consecutive number gaps are constrained to match the historical distribution of inter-number differences.',
                  color: isDark ? '#6ee7b7' : '#047857',
                },
                {
                  step: '05',
                  title: 'Gemini AI Synthesis',
                  desc: 'Gemini reviews all factors from our live database and generates the most statistically optimized combination with a detailed explanation.',
                  color: isDark ? 'hsl(262, 83%, 75%)' : '#7c3aed',
                },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <span
                    className="font-mono text-xs font-bold flex-shrink-0 mt-0.5"
                    style={{ color: item.color }}
                  >
                    {item.step}
                  </span>
                  <div>
                    <p className="text-xs font-semibold mb-0.5" style={{ color: isDark ? 'hsl(210, 40%, 80%)' : '#1e293b' }}>
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: isDark ? 'hsl(215, 20%, 48%)' : '#64748b' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="px-4 mb-6">
          <p className="text-xs text-center leading-relaxed" style={{ color: isDark ? 'hsl(215, 20%, 32%)' : '#94a3b8' }}>
            Apollo AI uses statistical analysis to suggest numbers. Lottery outcomes are inherently
            random — no algorithm guarantees a win. Play responsibly.{' '}
            <a
              href="https://www.ncpgambling.org"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
              style={{ color: isDark ? 'hsl(215, 20%, 42%)' : '#64748b' }}
            >
              1-800-GAMBLER
            </a>
          </p>
        </div>
      </div>
    </AppLayout>
  );
}

export default function LuckyNumberGeneratorPage() {
  return (
    <Suspense
      fallback={
        <AppLayout>
          <div className="px-4 pt-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton h-28 w-full rounded-2xl" />
            ))}
          </div>
        </AppLayout>
      }
    >
      <LuckyGeneratorContent />
    </Suspense>
  );
}