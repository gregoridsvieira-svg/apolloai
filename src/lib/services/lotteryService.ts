'use client';

import { createClient } from '@/lib/supabase/client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LotteryGame {
  id: string;
  name: string;
  shortName: string;
  mainPool: number;
  bonusPool: number | null;
  ballCount: number;
  drawDays: string;
  color: string;
  odds: string | null;
  isActive: boolean;
}

export interface DrawResult {
  id: string;
  gameId: string;
  drawDate: string;
  drawTime: string | null;
  drawNumber: string | null;
  numbers: number[];
  bonusNumber: number | null;
  bonusLabel: string | null;
  jackpotAmount: string;
  jackpotWon: boolean;
  winnersCount: number;
  matchFive: number;
  matchFour: number;
  powerPlay: string | null;
}

export interface JackpotSnapshot {
  id: string;
  gameId: string;
  jackpotAmount: string;
  jackpotMillions: number | null;
  cashValue: string | null;
  nextDrawDate: string | null;
  nextDrawTime: string | null;
  trending: string;
  trendValue: string | null;
  isRecord: boolean;
  snapshotAt: string;
}

export interface NumberFrequency {
  id: string;
  gameId: string;
  numberValue: number;
  frequency: number;
  temperature: 'hot' | 'warm' | 'cold' | 'overdue' | 'neutral';
  lastDrawnDrawsAgo: number;
  drawsAnalyzed: number;
}

// ─── Row → camelCase converters ───────────────────────────────────────────────

function toDrawResult(row: any): DrawResult {
  return {
    id: row.id,
    gameId: row.game_id,
    drawDate: row.draw_date,
    drawTime: row.draw_time,
    drawNumber: row.draw_number,
    numbers: row.numbers,
    bonusNumber: row.bonus_number,
    bonusLabel: row.bonus_label,
    jackpotAmount: row.jackpot_amount,
    jackpotWon: row.jackpot_won,
    winnersCount: row.winners_count,
    matchFive: row.match_five,
    matchFour: row.match_four,
    powerPlay: row.power_play,
  };
}

function toJackpotSnapshot(row: any): JackpotSnapshot {
  return {
    id: row.id,
    gameId: row.game_id,
    jackpotAmount: row.jackpot_amount,
    jackpotMillions: row.jackpot_millions,
    cashValue: row.cash_value,
    nextDrawDate: row.next_draw_date,
    nextDrawTime: row.next_draw_time,
    trending: row.trending,
    trendValue: row.trend_value,
    isRecord: row.is_record,
    snapshotAt: row.snapshot_at,
  };
}

function toNumberFrequency(row: any): NumberFrequency {
  return {
    id: row.id,
    gameId: row.game_id,
    numberValue: row.number_value,
    frequency: row.frequency,
    temperature: row.temperature,
    lastDrawnDrawsAgo: row.last_drawn_draws_ago,
    drawsAnalyzed: row.draws_analyzed,
  };
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const lotteryService = {
  /** Fetch latest jackpot snapshot for every game */
  async getLatestJackpots(): Promise<JackpotSnapshot[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('jackpot_snapshots')
      .select('*')
      .order('snapshot_at', { ascending: false });

    if (error) {
      console.error('getLatestJackpots error:', error.message);
      return [];
    }

    // Keep only the most recent snapshot per game
    const seen = new Set<string>();
    const latest: JackpotSnapshot[] = [];
    for (const row of data || []) {
      if (!seen.has(row.game_id)) {
        seen.add(row.game_id);
        latest.push(toJackpotSnapshot(row));
      }
    }
    return latest;
  },

  /** Fetch recent draw results across all games */
  async getRecentDraws(limit = 10): Promise<DrawResult[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('draw_results')
      .select('*')
      .order('draw_date', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('getRecentDraws error:', error.message);
      return [];
    }
    return (data || []).map(toDrawResult);
  },

  /** Fetch draw history for a specific game */
  async getDrawHistory(gameId: string, limit = 10): Promise<DrawResult[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('draw_results')
      .select('*')
      .eq('game_id', gameId)
      .order('draw_date', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('getDrawHistory error:', error.message);
      return [];
    }
    return (data || []).map(toDrawResult);
  },

  /** Fetch number frequencies for a game */
  async getNumberFrequencies(gameId: string): Promise<NumberFrequency[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('number_frequencies')
      .select('*')
      .eq('game_id', gameId)
      .order('frequency', { ascending: false });

    if (error) {
      console.error('getNumberFrequencies error:', error.message);
      return [];
    }
    return (data || []).map(toNumberFrequency);
  },

  /** Fetch jackpot history for trend chart */
  async getJackpotHistory(gameId: string, limit = 20): Promise<JackpotSnapshot[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('jackpot_snapshots')
      .select('*')
      .eq('game_id', gameId)
      .order('snapshot_at', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('getJackpotHistory error:', error.message);
      return [];
    }
    return (data || []).map(toJackpotSnapshot);
  },

  /** Subscribe to new draw results (real-time) */
  subscribeToDrawResults(onInsert: (draw: DrawResult) => void) {
    const supabase = createClient();
    const channel = supabase
      .channel('draw_results_live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'draw_results' },
        (payload) => onInsert(toDrawResult(payload.new))
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  },

  /** Subscribe to jackpot snapshot updates (real-time) */
  subscribeToJackpots(onUpdate: (snapshot: JackpotSnapshot) => void) {
    const supabase = createClient();
    const channel = supabase
      .channel('jackpot_snapshots_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'jackpot_snapshots' },
        (payload) => {
          if (payload.new) onUpdate(toJackpotSnapshot(payload.new));
        }
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  },

  /** Subscribe to number frequency updates for a game (real-time) */
  subscribeToFrequencies(gameId: string, onUpdate: (freq: NumberFrequency) => void) {
    const supabase = createClient();
    const channel = supabase
      .channel(`number_frequencies_${gameId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'number_frequencies',
          filter: `game_id=eq.${gameId}`,
        },
        (payload) => {
          if (payload.new) onUpdate(toNumberFrequency(payload.new));
        }
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  },
};
