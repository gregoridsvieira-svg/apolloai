import { NextResponse } from 'next/server';

// ─── NY Open Data (data.ny.gov) Socrata endpoints — no API key required ──────
const NY_BASE = 'https://data.ny.gov/resource';

const DATASETS = {
  powerball:    `${NY_BASE}/d6yy-54nr.json`,
  megamillions: `${NY_BASE}/5xaw-6ayf.json`,
  cash4life:    `${NY_BASE}/kwxv-fwze.json`,
  pick34:       `${NY_BASE}/wyni-sezg.json`,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatJackpot(raw: string | number | undefined): string {
  if (!raw) return 'N/A';
  const str = String(raw).trim();
  if (str.startsWith('$')) return str;
  const num = parseFloat(str);
  if (isNaN(num)) return str;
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

async function fetchCash4Life() {
  const res = await fetch(
    `${DATASETS.cash4life}?$order=draw_date+DESC&$limit=50`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`Cash4Life fetch failed: ${res.status}`);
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
  // Gracefully handle missing service role key
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey || serviceRoleKey === 'your-supabase-service-role-key-here') {
    return NextResponse.json(
      {
        success: false,
        error: 'SUPABASE_SERVICE_ROLE_KEY is not configured. Add it to your environment variables to enable live sync.',
        synced: {},
      },
      { status: 503 }
    );
  }

  // Dynamically import to avoid crashes when key is missing
  const { createServiceClient } = await import('@/lib/supabase/server');

  try {
    const supabase = createServiceClient();

    // Fetch all sources in parallel
    const [pbRaw, mmRaw, c4lRaw, p34Raw] = await Promise.allSettled([
      fetchPowerball(),
      fetchMegaMillions(),
      fetchCash4Life(),
      fetchPick34(),
    ]);

    const errors: string[] = [];
    const synced: Record<string, number> = {};

    // ── Powerball ──────────────────────────────────────────────────────────────
    // NY API fields: draw_date, winning_numbers ("n1 n2 n3 n4 n5 PB"), multiplier
    if (pbRaw.status === 'fulfilled') {
      const rows = pbRaw.value;

      const fixedDrawRows = rows
        .map((r: any) => {
          const allNums = parseNumbers(r.winning_numbers);
          // Format: "n1 n2 n3 n4 n5 PB" — first 5 are main, 6th is Powerball
          const mainNums = allNums.slice(0, 5);
          const pb = allNums.length >= 6 ? allNums[5] : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length !== 5) return null;
          return {
            game_id: 'powerball',
            draw_date: date,
            draw_time: '10:59 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: pb,
            bonus_label: 'PB',
            jackpot_amount: formatJackpot(r.jackpot),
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

        // Jackpot snapshot — upsert by game_id using a temp table approach
        const latest = rows[0];
        if (latest) {
          const jackpotVal = parseFloat(String(latest.jackpot || '0'));
          const jackpotM = jackpotVal >= 1_000_000 ? jackpotVal / 1_000_000 : null;

          // Delete old snapshots for this game and insert fresh one
          await supabase.from('jackpot_snapshots').delete().eq('game_id', 'powerball');
          const { error: jErr } = await supabase.from('jackpot_snapshots').insert({
            game_id: 'powerball',
            jackpot_amount: formatJackpot(latest.jackpot),
            jackpot_millions: jackpotM,
            cash_value: null,
            next_draw_date: null,
            next_draw_time: '10:59 PM ET',
            trending: 'up',
            trend_value: null,
            is_record: false,
          });
          if (jErr) errors.push(`Powerball jackpot: ${jErr.message}`);
          else synced['powerball_jackpot'] = 1;
        }

        // Frequencies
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
    }

    // ── Mega Millions ──────────────────────────────────────────────────────────
    // NY API fields: draw_date, winning_numbers ("n1 n2 n3 n4 n5"), mega_ball, multiplier
    if (mmRaw.status === 'fulfilled') {
      const rows = mmRaw.value;

      const fixedDrawRows = rows
        .map((r: any) => {
          const mainNums = parseNumbers(r.winning_numbers).slice(0, 5);
          // mega_ball is a separate field in the Mega Millions dataset
          const mb = r.mega_ball ? parseInt(String(r.mega_ball).trim(), 10) : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length !== 5) return null;
          return {
            game_id: 'mega-millions',
            draw_date: date,
            draw_time: '11:00 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: isNaN(mb as number) ? null : mb,
            bonus_label: 'MB',
            jackpot_amount: formatJackpot(r.jackpot),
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

        const latest = rows[0];
        if (latest) {
          const jackpotVal = parseFloat(String(latest.jackpot || '0'));
          const jackpotM = jackpotVal >= 1_000_000 ? jackpotVal / 1_000_000 : null;

          await supabase.from('jackpot_snapshots').delete().eq('game_id', 'mega-millions');
          const { error: jErr } = await supabase.from('jackpot_snapshots').insert({
            game_id: 'mega-millions',
            jackpot_amount: formatJackpot(latest.jackpot),
            jackpot_millions: jackpotM,
            cash_value: null,
            next_draw_date: null,
            next_draw_time: '11:00 PM ET',
            trending: 'up',
            trend_value: null,
            is_record: false,
          });
          if (jErr) errors.push(`Mega Millions jackpot: ${jErr.message}`);
          else synced['megamillions_jackpot'] = 1;
        }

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
    }

    // ── Cash4Life ──────────────────────────────────────────────────────────────
    // NY API fields: draw_date, winning_numbers ("n1 n2 n3 n4 n5"), cash_ball
    if (c4lRaw.status === 'fulfilled') {
      const rows = c4lRaw.value;

      const fixedDrawRows = rows
        .map((r: any) => {
          const mainNums = parseNumbers(r.winning_numbers).slice(0, 5);
          // cash_ball is a separate field
          const cb = r.cash_ball ? parseInt(String(r.cash_ball).trim(), 10) : null;
          const date = toISODate(r.draw_date);
          if (!date || mainNums.length < 4) return null;
          return {
            game_id: 'cash4life',
            draw_date: date,
            draw_time: '9:00 PM ET',
            draw_number: null,
            numbers: mainNums,
            bonus_number: cb && !isNaN(cb) ? cb : null,
            bonus_label: 'CB',
            jackpot_amount: '$1K/day',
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
        if (error) errors.push(`Cash4Life draws: ${error.message}`);
        else synced['cash4life_draws'] = fixedDrawRows.length;

        const freqData = computeFrequencies(
          'cash4life',
          fixedDrawRows.map((r: any) => ({ numbers: r.numbers })),
          60
        );
        const { error: fErr } = await supabase
          .from('number_frequencies')
          .upsert(freqData, { onConflict: 'game_id,number_value' });
        if (fErr) errors.push(`Cash4Life frequencies: ${fErr.message}`);
        else synced['cash4life_frequencies'] = freqData.length;
      }
    } else {
      errors.push(`Cash4Life fetch: ${(c4lRaw as PromiseRejectedResult).reason}`);
    }

    // ── Pick 3 & Pick 4 ────────────────────────────────────────────────────────
    // NY API fields: draw_date, win4_midday, win4_evening, pick3_midday, pick3_evening
    // NOTE: Pick3/Pick4 have 2 draws/day. We use draw_number to differentiate
    // and rely on the unique index on (game_id, draw_date) by deduplicating per session.
    if (p34Raw.status === 'fulfilled') {
      const rows = p34Raw.value;

      // For Pick3/Pick4, since there are 2 draws per day and the DB unique constraint
      // is on (game_id, draw_date), we only keep the EVENING draw (most recent per day)
      // to avoid conflicts. Midday draws are stored with a modified date key.
      const pick3Map = new Map<string, any>();
      const pick4Map = new Map<string, any>();

      for (const r of rows) {
        const date = toISODate(r.draw_date);
        if (!date) continue;

        // Pick 3 — try field names used by NY Open Data
        const p3Evening = r.pick3_evening || r.evening_pick3 || r.pick_3_evening;
        const p3Midday  = r.pick3_midday  || r.midday_pick3  || r.pick_3_midday;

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
          if (nums.length === 3 && !pick3Map.has(`${date}_evening`)) {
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

        // Pick 4 — try field names used by NY Open Data
        const p4Evening = r.pick4_evening || r.evening_pick4 || r.win4_evening || r.pick_4_evening;
        const p4Midday  = r.pick4_midday  || r.midday_pick4  || r.win4_midday  || r.pick_4_midday;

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
          if (nums.length === 4 && !pick4Map.has(`${date}_evening`)) {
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

      // Log raw field names from first row for debugging
      if (rows.length > 0) {
        const sampleKeys = Object.keys(rows[0]);
        console.log('[sync-lottery] Pick3/4 API fields:', sampleKeys.join(', '));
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
