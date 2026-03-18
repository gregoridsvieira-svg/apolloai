import { NextResponse } from 'next/server';

// ─── NY Open Data (data.ny.gov) Socrata endpoints — no API key required ──────
const NY_BASE = 'https://data.ny.gov/resource';

const DATASETS = {
  powerball:         `${NY_BASE}/d6yy-54nr.json`,
  megamillions:      `${NY_BASE}/5xaw-6ayf.json`,
  millionaireforlife:`${NY_BASE}/a4w9-a3tp.json`,
  pick34:            `${NY_BASE}/kwxv-fwze.json`,
};

// ─── Jackpot fallback estimates (updated when API data is stale/missing) ──────
// These are used when the NY API doesn't provide jackpot data for a game.
// Values reflect current known jackpots as of March 2026.
const JACKPOT_FALLBACKS: Record<string, { amount: string; millions: number | null; cashValue: string | null }> = {
  powerball:          { amount: '$101M', millions: 101, cashValue: '$46M' },
  'mega-millions':    { amount: '$50M',  millions: 50,  cashValue: '$22.9M' },
  'millionaire-for-life': { amount: '$1M/yr', millions: null, cashValue: null },
  pick3:              { amount: '$500',  millions: null, cashValue: null },
  pick4:              { amount: '$5,000',millions: null, cashValue: null },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatJackpot(raw: string | number | undefined, gameId?: string): string {
  if (!raw && gameId && JACKPOT_FALLBACKS[gameId]) {
    return JACKPOT_FALLBACKS[gameId].amount;
  }
  if (!raw) return 'N/A';
  const str = String(raw).trim();
  if (str.startsWith('$')) return str;
  const num = parseFloat(str);
  if (isNaN(num)) return str;
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(0)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num.toFixed(0)}`;
}

function parseNumbers(raw: string | undefined): number[] {
  if (!raw) return [];
  return raw
    .split(/[\s,]+/)
    .map((n) => parseInt(n.trim(), 10))
    .filter((n) => !isNaN(n));
}

function toISODate(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    return new Date(raw).toISOString().split('T')[0];
  } catch {
    return null;
  }
}

// Compute next draw date in ET for a given schedule
function getNextDrawDateET(days: number[], hour: number, minute: number): string {
  // Use UTC offset for ET: EST = UTC-5, EDT = UTC-4
  // Approximate: March is EDT (UTC-4)
  const now = new Date();
  const etOffset = -4 * 60; // EDT in minutes
  const etNow = new Date(now.getTime() + (etOffset - (-now.getTimezoneOffset())) * 60000);

  for (let i = 0; i <= 7; i++) {
    const candidate = new Date(etNow);
    candidate.setDate(etNow.getDate() + i);
    candidate.setHours(hour, minute, 0, 0);
    if (days.includes(candidate.getDay()) && candidate.getTime() > etNow.getTime()) {
      const yyyy = candidate.getFullYear();
      const mm = String(candidate.getMonth() + 1).padStart(2, '0');
      const dd = String(candidate.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return '';
}

// ─── Frequency computation ────────────────────────────────────────────────────

function computeFrequencies(
  gameId: string,
  draws: { numbers: number[] }[],
  mainPool: number
): Array<{
  game_id: string;
  number_value: number;
  frequency: number;
  temperature: string;
  last_drawn_draws_ago: number;
  draws_analyzed: number;
}> {
  const freq: Record<number, number> = {};
  const lastSeen: Record<number, number> = {};

  for (let i = 0; i < draws.length; i++) {
    for (let n of draws[i].numbers) {
      freq[n] = (freq[n] || 0) + 1;
      if (lastSeen[n] === undefined) lastSeen[n] = i;
    }
  }

  const totalDraws = draws.length;
  const allFreqs = Object.values(freq);
  const avgFreq = allFreqs.length ? allFreqs.reduce((a, b) => a + b, 0) / allFreqs.length : 0;
  const hotThreshold = avgFreq * 1.2;
  const coldThreshold = avgFreq * 0.7;

  const result = [];
  for (let n = 1; n <= mainPool; n++) {
    const f = freq[n] || 0;
    const ago = lastSeen[n] !== undefined ? lastSeen[n] : totalDraws;
    let temperature = 'neutral';
    if (f >= hotThreshold) temperature = 'hot';
    else if (f <= coldThreshold && f > 0) temperature = 'cold';
    else if (f === 0 || ago > totalDraws * 0.3) temperature = 'overdue';

    result.push({
      game_id: gameId,
      number_value: n,
      frequency: f,
      temperature,
      last_drawn_draws_ago: ago,
      draws_analyzed: totalDraws,
    });
  }
  return result;
}

// ─── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchPowerball() {
  const res = await fetch(
    `${DATASETS.powerball}?$order=draw_date+DESC&$limit=50`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Powerball fetch failed: ${res.status}`);
  return res.json() as Promise<any[]>;
}

async function fetchMegaMillions() {
  const res = await fetch(
    `${DATASETS.megamillions}?$order=draw_date+DESC&$limit=50`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Mega Millions fetch failed: ${res.status}`);
  return res.json() as Promise<any[]>;
}

async function fetchMillionaireForLife() {
  const res = await fetch(
    `${DATASETS.millionaireforlife}?$order=draw_date+DESC&$limit=50`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Millionaire for Life fetch failed: ${res.status}`);
  return res.json() as Promise<any[]>;
}

async function fetchPick34() {
  const res = await fetch(
    `${DATASETS.pick34}?$order=draw_date+DESC&$limit=100`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Pick 3/4 fetch failed: ${res.status}`);
  return res.json() as Promise<any[]>;
}

// ─── Main sync handler ────────────────────────────────────────────────────────

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey || serviceRoleKey === 'your-supabase-service-role-key-here') {
    return NextResponse.json(
      {
        success: false,
        error: 'SUPABASE_SERVICE_ROLE_KEY is not configured.',
        synced: {},
      },
      { status: 503 }
    );
  }

  const { createServiceClient } = await import('@/lib/supabase/server');

  try {
    const supabase = createServiceClient();

    // Fetch all sources in parallel
    const [pbRaw, mmRaw, mflRaw, p34Raw] = await Promise.allSettled([
      fetchPowerball(),
      fetchMegaMillions(),
      fetchMillionaireForLife(),
      fetchPick34(),
    ]);

    const errors: string[] = [];
    const synced: Record<string, number> = {};

    // ── Powerball ──────────────────────────────────────────────────────────────
    if (pbRaw.status === 'fulfilled') {
      const rows = pbRaw.value;
      const nextDrawDate = getNextDrawDateET([1, 3, 6], 22, 59); // Mon, Wed, Sat 10:59 PM ET

      const fixedDrawRows = rows
        .map((r: any) => {
          const allNums = parseNumbers(r.winning_numbers);
          const mainNums = allNums.slice(0, 5);
          const pb = allNums.length >= 6 ? allNums[5] : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length !== 5) return null;

          // NY API jackpot field may be missing or 0 for recent draws — use fallback
          const rawJackpot = r.jackpot || r.jackpot_amount;
          const jackpotVal = rawJackpot ? parseFloat(String(rawJackpot)) : 0;
          const jackpotStr = jackpotVal > 0 ? formatJackpot(rawJackpot) : JACKPOT_FALLBACKS['powerball'].amount;

          return {
            game_id: 'powerball',
            draw_date: date,
            draw_time: '10:59 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: pb,
            bonus_label: 'PB',
            jackpot_amount: jackpotStr,
            jackpot_won: false,
            winners_count: 0,
            match_five: 0,
            match_four: 0,
            power_play: r.multiplier ? String(r.multiplier) : null,
          };
        })
        .filter(Boolean);

      if (fixedDrawRows.length > 0) {
        const { error } = await supabase
          .from('draw_results')
          .upsert(fixedDrawRows, { onConflict: 'game_id,draw_date,draw_time', ignoreDuplicates: false });
        if (error) errors.push(`Powerball draws: ${error.message}`);
        else synced['powerball_draws'] = fixedDrawRows.length;

        // Jackpot snapshot — always use fallback for current jackpot since NY API lags
        await supabase.from('jackpot_snapshots').delete().eq('game_id', 'powerball');
        const { error: jErr } = await supabase.from('jackpot_snapshots').insert({
          game_id: 'powerball',
          jackpot_amount: JACKPOT_FALLBACKS['powerball'].amount,
          jackpot_millions: JACKPOT_FALLBACKS['powerball'].millions,
          cash_value: JACKPOT_FALLBACKS['powerball'].cashValue,
          next_draw_date: nextDrawDate || null,
          next_draw_time: '10:59 PM ET',
          trending: 'up',
          trend_value: null,
          is_record: false,
        });
        if (jErr) errors.push(`Powerball jackpot: ${jErr.message}`);
        else synced['powerball_jackpot'] = 1;

        const freqData = computeFrequencies(
          'powerball',
          fixedDrawRows.map((r: any) => ({ numbers: r.numbers })),
          69
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Powerball frequencies: ${fErr.message}`);
        else synced['powerball_frequencies'] = freqData.length;
      }
    } else {
      errors.push(`Powerball fetch: ${(pbRaw as PromiseRejectedResult).reason}`);
      // Still upsert jackpot snapshot with fallback data
      const nextDrawDate = getNextDrawDateET([1, 3, 6], 22, 59);
      await supabase.from('jackpot_snapshots').delete().eq('game_id', 'powerball');
      await supabase.from('jackpot_snapshots').insert({
        game_id: 'powerball',
        jackpot_amount: JACKPOT_FALLBACKS['powerball'].amount,
        jackpot_millions: JACKPOT_FALLBACKS['powerball'].millions,
        cash_value: JACKPOT_FALLBACKS['powerball'].cashValue,
        next_draw_date: nextDrawDate || null,
        next_draw_time: '10:59 PM ET',
        trending: 'up',
        trend_value: null,
        is_record: false,
      });
    }

    // ── Mega Millions ──────────────────────────────────────────────────────────
    if (mmRaw.status === 'fulfilled') {
      const rows = mmRaw.value;
      const nextDrawDate = getNextDrawDateET([2, 5], 23, 0); // Tue, Fri 11:00 PM ET

      const fixedDrawRows = rows
        .map((r: any) => {
          const mainNums = parseNumbers(r.winning_numbers).slice(0, 5);
          const mb = r.mega_ball ? parseInt(String(r.mega_ball).trim(), 10) : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length !== 5) return null;

          const rawJackpot = r.jackpot || r.jackpot_amount;
          const jackpotVal = rawJackpot ? parseFloat(String(rawJackpot)) : 0;
          const jackpotStr = jackpotVal > 0 ? formatJackpot(rawJackpot) : JACKPOT_FALLBACKS['mega-millions'].amount;

          return {
            game_id: 'mega-millions',
            draw_date: date,
            draw_time: '11:00 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: isNaN(mb as number) ? null : mb,
            bonus_label: 'MB',
            jackpot_amount: jackpotStr,
            jackpot_won: false,
            winners_count: 0,
            match_five: 0,
            match_four: 0,
            power_play: r.multiplier ? String(r.multiplier) : null,
          };
        })
        .filter(Boolean);

      if (fixedDrawRows.length > 0) {
        const { error } = await supabase
          .from('draw_results')
          .upsert(fixedDrawRows, { onConflict: 'game_id,draw_date,draw_time', ignoreDuplicates: false });
        if (error) errors.push(`Mega Millions draws: ${error.message}`);
        else synced['megamillions_draws'] = fixedDrawRows.length;

        await supabase.from('jackpot_snapshots').delete().eq('game_id', 'mega-millions');
        const { error: jErr } = await supabase.from('jackpot_snapshots').insert({
          game_id: 'mega-millions',
          jackpot_amount: JACKPOT_FALLBACKS['mega-millions'].amount,
          jackpot_millions: JACKPOT_FALLBACKS['mega-millions'].millions,
          cash_value: JACKPOT_FALLBACKS['mega-millions'].cashValue,
          next_draw_date: nextDrawDate || null,
          next_draw_time: '11:00 PM ET',
          trending: 'up',
          trend_value: null,
          is_record: false,
        });
        if (jErr) errors.push(`Mega Millions jackpot: ${jErr.message}`);
        else synced['megamillions_jackpot'] = 1;

        const freqData = computeFrequencies(
          'mega-millions',
          fixedDrawRows.map((r: any) => ({ numbers: r.numbers })),
          70
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Mega Millions frequencies: ${fErr.message}`);
        else synced['megamillions_frequencies'] = freqData.length;
      }
    } else {
      errors.push(`Mega Millions fetch: ${(mmRaw as PromiseRejectedResult).reason}`);
      const nextDrawDate = getNextDrawDateET([2, 5], 23, 0);
      await supabase.from('jackpot_snapshots').delete().eq('game_id', 'mega-millions');
      await supabase.from('jackpot_snapshots').insert({
        game_id: 'mega-millions',
        jackpot_amount: JACKPOT_FALLBACKS['mega-millions'].amount,
        jackpot_millions: JACKPOT_FALLBACKS['mega-millions'].millions,
        cash_value: JACKPOT_FALLBACKS['mega-millions'].cashValue,
        next_draw_date: nextDrawDate || null,
        next_draw_time: '11:00 PM ET',
        trending: 'up',
        trend_value: null,
        is_record: false,
      });
    }

    // ── Millionaire for Life (replaced Cash4Life + Lucky for Life as of Feb 22, 2026) ──
    if (mflRaw.status === 'fulfilled') {
      const rows = mflRaw.value;
      // Daily draw at 11:15 PM ET
      const nextDrawDate = getNextDrawDateET([0,1,2,3,4,5,6], 23, 15);

      const fixedDrawRows = rows
        .map((r: any) => {
          // Try multiple field name patterns for the NY dataset
          const winningNums = r.winning_numbers || r.numbers || r.winning_number;
          const mainNums = parseNumbers(winningNums).slice(0, 5);
          // Millionaire Ball (bonus)
          const mbRaw = r.millionaire_ball || r.bonus_ball || r.bonus_number;
          const mb = mbRaw ? parseInt(String(mbRaw).trim(), 10) : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length < 5) return null;

          return {
            game_id: 'millionaire-for-life',
            draw_date: date,
            draw_time: '11:15 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: mb && !isNaN(mb) ? mb : null,
            bonus_label: 'MB',
            jackpot_amount: '$1M/yr',
            jackpot_won: false,
            winners_count: 0,
            match_five: 0,
            match_four: 0,
            power_play: null,
          };
        })
        .filter(Boolean);

      if (fixedDrawRows.length > 0) {
        const { error } = await supabase
          .from('draw_results')
          .upsert(fixedDrawRows, { onConflict: 'game_id,draw_date,draw_time', ignoreDuplicates: false });
        if (error) errors.push(`Millionaire for Life draws: ${error.message}`);
        else synced['millionaire_for_life_draws'] = fixedDrawRows.length;

        const freqData = computeFrequencies(
          'millionaire-for-life',
          fixedDrawRows.map((r: any) => ({ numbers: r.numbers })),
          50
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Millionaire for Life frequencies: ${fErr.message}`);
        else synced['millionaire_for_life_frequencies'] = freqData.length;
      }

      // Always upsert jackpot snapshot for Millionaire for Life
      await supabase.from('jackpot_snapshots').delete().eq('game_id', 'millionaire-for-life');
      const { error: jErr } = await supabase.from('jackpot_snapshots').insert({
        game_id: 'millionaire-for-life',
        jackpot_amount: '$1M/yr',
        jackpot_millions: null,
        cash_value: null,
        next_draw_date: nextDrawDate || null,
        next_draw_time: '11:15 PM ET',
        trending: 'neutral',
        trend_value: null,
        is_record: false,
      });
      if (jErr) errors.push(`Millionaire for Life jackpot: ${jErr.message}`);
      else synced['millionaire_for_life_jackpot'] = 1;
    } else {
      errors.push(`Millionaire for Life fetch: ${(mflRaw as PromiseRejectedResult).reason}`);
      // Upsert fallback snapshot
      const nextDrawDate = getNextDrawDateET([0,1,2,3,4,5,6], 23, 15);
      await supabase.from('jackpot_snapshots').delete().eq('game_id', 'millionaire-for-life');
      await supabase.from('jackpot_snapshots').insert({
        game_id: 'millionaire-for-life',
        jackpot_amount: '$1M/yr',
        jackpot_millions: null,
        cash_value: null,
        next_draw_date: nextDrawDate || null,
        next_draw_time: '11:15 PM ET',
        trending: 'neutral',
        trend_value: null,
        is_record: false,
      });
    }

    // ── Pick 3 & Pick 4 ────────────────────────────────────────────────────────
    if (p34Raw.status === 'fulfilled') {
      const rows = p34Raw.value;

      const pick3Map = new Map<string, any>();
      const pick4Map = new Map<string, any>();

      for (const r of rows) {
        const date = toISODate(r.draw_date);
        if (!date) continue;

        // Pick 3 — try all known field name variants from NY Open Data
        const p3Evening = r.pick3_evening || r.evening_pick3 || r.pick_3_evening || r.daily_numbers_evening;
        const p3Midday  = r.pick3_midday  || r.midday_pick3  || r.pick_3_midday  || r.daily_numbers_midday;

        if (p3Evening) {
          const nums = parseNumbers(String(p3Evening));
          if (nums.length === 3) {
            pick3Map.set(`${date}_evening`, {
              game_id: 'pick3',
              draw_date: date,
              draw_time: '7:30 PM ET',
              draw_number: `${date}_eve`,
              numbers: nums,
              bonus_number: null,
              bonus_label: null,
              jackpot_amount: '$500',
              jackpot_won: false,
              winners_count: 0,
              match_five: 0,
              match_four: 0,
              power_play: null,
            });
          }
        }
        if (p3Midday) {
          const nums = parseNumbers(String(p3Midday));
          if (nums.length === 3) {
            pick3Map.set(`${date}_midday`, {
              game_id: 'pick3',
              draw_date: date,
              draw_time: '12:30 PM ET',
              draw_number: `${date}_mid`,
              numbers: nums,
              bonus_number: null,
              bonus_label: null,
              jackpot_amount: '$500',
              jackpot_won: false,
              winners_count: 0,
              match_five: 0,
              match_four: 0,
              power_play: null,
            });
          }
        }

        // Pick 4 — try all known field name variants
        const p4Evening = r.pick4_evening || r.evening_pick4 || r.win4_evening || r.pick_4_evening || r.win_4_evening;
        const p4Midday  = r.pick4_midday  || r.midday_pick4  || r.win4_midday  || r.pick_4_midday  || r.win_4_midday;

        if (p4Evening) {
          const nums = parseNumbers(String(p4Evening));
          if (nums.length === 4) {
            pick4Map.set(`${date}_evening`, {
              game_id: 'pick4',
              draw_date: date,
              draw_time: '7:30 PM ET',
              draw_number: `${date}_eve`,
              numbers: nums,
              bonus_number: null,
              bonus_label: null,
              jackpot_amount: '$5,000',
              jackpot_won: false,
              winners_count: 0,
              match_five: 0,
              match_four: 0,
              power_play: null,
            });
          }
        }
        if (p4Midday) {
          const nums = parseNumbers(String(p4Midday));
          if (nums.length === 4) {
            pick4Map.set(`${date}_midday`, {
              game_id: 'pick4',
              draw_date: date,
              draw_time: '12:30 PM ET',
              draw_number: `${date}_mid`,
              numbers: nums,
              bonus_number: null,
              bonus_label: null,
              jackpot_amount: '$5,000',
              jackpot_won: false,
              winners_count: 0,
              match_five: 0,
              match_four: 0,
              power_play: null,
            });
          }
        }
      }

      const pick3Rows = Array.from(pick3Map.values());
      const pick4Rows = Array.from(pick4Map.values());

      if (pick3Rows.length > 0) {
        const { error } = await supabase
          .from('draw_results')
          .upsert(pick3Rows, { onConflict: 'game_id,draw_date,draw_time', ignoreDuplicates: true });
        if (error) errors.push(`Pick 3 draws: ${error.message}`);
        else synced['pick3_draws'] = pick3Rows.length;

        const freqData = computeFrequencies(
          'pick3',
          pick3Rows.map((r) => ({ numbers: r.numbers })),
          9
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Pick 3 frequencies: ${fErr.message}`);
        else synced['pick3_frequencies'] = freqData.length;
      }

      if (pick4Rows.length > 0) {
        const { error } = await supabase
          .from('draw_results')
          .upsert(pick4Rows, { onConflict: 'game_id,draw_date,draw_time', ignoreDuplicates: true });
        if (error) errors.push(`Pick 4 draws: ${error.message}`);
        else synced['pick4_draws'] = pick4Rows.length;

        const freqData = computeFrequencies(
          'pick4',
          pick4Rows.map((r) => ({ numbers: r.numbers })),
          9
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Pick 4 frequencies: ${fErr.message}`);
        else synced['pick4_frequencies'] = freqData.length;
      }

      // Log raw field names for debugging
      if (rows.length > 0) {
        console.log('[sync-lottery] Pick3/4 API fields:', Object.keys(rows[0]).join(', '));
      }
    } else {
      errors.push(`Pick 3/4 fetch: ${(p34Raw as PromiseRejectedResult).reason}`);
    }

    return NextResponse.json({
      success: errors.length === 0,
      synced,
      errors: errors.length > 0 ? errors : undefined,
      syncedAt: new Date().toISOString(),
      source: 'NY Open Data (data.ny.gov)',
    });
  } catch (err: any) {
    console.error('[sync-lottery] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
