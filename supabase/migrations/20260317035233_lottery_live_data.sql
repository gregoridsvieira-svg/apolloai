-- Lottery Live Data Migration
-- Tables: lottery_games, draw_results, jackpot_snapshots, number_frequencies

-- ─── 1. TABLES ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.lottery_games (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  main_pool INTEGER NOT NULL,
  bonus_pool INTEGER,
  ball_count INTEGER NOT NULL DEFAULT 5,
  draw_days TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'orange',
  odds TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.draw_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES public.lottery_games(id) ON DELETE CASCADE,
  draw_date DATE NOT NULL,
  draw_time TEXT,
  draw_number TEXT,
  numbers INTEGER[] NOT NULL,
  bonus_number INTEGER,
  bonus_label TEXT,
  jackpot_amount TEXT NOT NULL,
  jackpot_won BOOLEAN DEFAULT false,
  winners_count INTEGER DEFAULT 0,
  match_five INTEGER DEFAULT 0,
  match_four INTEGER DEFAULT 0,
  power_play TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.jackpot_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES public.lottery_games(id) ON DELETE CASCADE,
  jackpot_amount TEXT NOT NULL,
  jackpot_millions NUMERIC,
  cash_value TEXT,
  next_draw_date DATE,
  next_draw_time TEXT,
  trending TEXT DEFAULT 'neutral',
  trend_value TEXT,
  is_record BOOLEAN DEFAULT false,
  snapshot_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.number_frequencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES public.lottery_games(id) ON DELETE CASCADE,
  number_value INTEGER NOT NULL,
  frequency INTEGER NOT NULL DEFAULT 0,
  temperature TEXT NOT NULL DEFAULT 'neutral',
  last_drawn_draws_ago INTEGER DEFAULT 0,
  draws_analyzed INTEGER DEFAULT 200,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (game_id, number_value)
);

-- ─── 2. INDEXES ──────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_draw_results_game_id ON public.draw_results(game_id);
CREATE INDEX IF NOT EXISTS idx_draw_results_draw_date ON public.draw_results(draw_date DESC);
CREATE INDEX IF NOT EXISTS idx_jackpot_snapshots_game_id ON public.jackpot_snapshots(game_id);
CREATE INDEX IF NOT EXISTS idx_jackpot_snapshots_at ON public.jackpot_snapshots(snapshot_at DESC);
CREATE INDEX IF NOT EXISTS idx_number_frequencies_game_id ON public.number_frequencies(game_id);
CREATE INDEX IF NOT EXISTS idx_number_frequencies_temp ON public.number_frequencies(game_id, temperature);

-- ─── 3. RLS ──────────────────────────────────────────────────────────────────

ALTER TABLE public.lottery_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draw_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jackpot_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.number_frequencies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_lottery_games" ON public.lottery_games;
CREATE POLICY "public_read_lottery_games" ON public.lottery_games FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "public_read_draw_results" ON public.draw_results;
CREATE POLICY "public_read_draw_results" ON public.draw_results FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "public_read_jackpot_snapshots" ON public.jackpot_snapshots;
CREATE POLICY "public_read_jackpot_snapshots" ON public.jackpot_snapshots FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "public_read_number_frequencies" ON public.number_frequencies;
CREATE POLICY "public_read_number_frequencies" ON public.number_frequencies FOR SELECT TO public USING (true);

-- ─── 4. MOCK DATA ────────────────────────────────────────────────────────────

DO $$
BEGIN
  -- Games
  INSERT INTO public.lottery_games (id, name, short_name, main_pool, bonus_pool, ball_count, draw_days, color, odds)
  VALUES
    ('powerball',      'Powerball',      'PB',  69, 26, 5, 'Mon · Wed · Sat', 'red',    '1 in 292,201,338'),
    ('mega-millions',  'Mega Millions',  'MM',  70, 25, 5, 'Tue · Fri',       'blue',   '1 in 302,575,350'),
    ('cash4life',      'Cash4Life',      'C4L', 60,  4, 5, 'Daily',           'green',  '1 in 21,846,048'),
    ('lucky-for-life', 'Lucky for Life', 'LFL', 48, 18, 5, 'Mon · Thu',       'purple', '1 in 30,821,472'),
    ('pick3',          'Pick 3',         'P3',   9,  0, 3, 'Daily (2x)',      'orange', '1 in 1,000'),
    ('pick4',          'Pick 4',         'P4',   9,  0, 4, 'Daily (2x)',      'orange', '1 in 10,000')
  ON CONFLICT (id) DO NOTHING;

  -- Jackpot snapshots
  INSERT INTO public.jackpot_snapshots (game_id, jackpot_amount, jackpot_millions, cash_value, next_draw_date, next_draw_time, trending, trend_value, is_record)
  VALUES
    ('powerball',      '$245M', 245, '$116.3M', '2026-03-18', '22:59', 'up',      '+$17M', false),
    ('mega-millions',  '$312M', 312, '$149.8M', '2026-03-17', '23:00', 'up',      '+$14M', false),
    ('cash4life',      '$1K/day', null, null,   '2026-03-17', '21:00', 'neutral', null,    false),
    ('lucky-for-life', '$1K/day', null, null,   '2026-03-18', '22:35', 'neutral', null,    false),
    ('pick3',          '$500',   null, null,    '2026-03-17', '20:00', 'neutral', null,    false),
    ('pick4',          '$5,000', null, null,    '2026-03-17', '20:00', 'neutral', null,    false)
  ON CONFLICT (id) DO NOTHING;

  -- Draw results
  INSERT INTO public.draw_results (game_id, draw_date, draw_time, draw_number, numbers, bonus_number, bonus_label, jackpot_amount, jackpot_won, winners_count, match_five, match_four, power_play)
  VALUES
    ('powerball',      '2026-03-15', '10:59 PM ET', '#1,847', ARRAY[9,30,42,50,52],  21, 'PB', '$228M', false, 0, 0, 47, '3x'),
    ('powerball',      '2026-03-12', '10:59 PM ET', '#1,846', ARRAY[3,15,28,44,61],   7, 'PB', '$207M', false, 0, 0, 38, '2x'),
    ('powerball',      '2026-03-10', '10:59 PM ET', '#1,845', ARRAY[18,33,41,58,64], 16, 'PB', '$185M', false, 0, 2, 31, '3x'),
    ('powerball',      '2026-03-08', '10:59 PM ET', '#1,844', ARRAY[5,22,37,49,56],   4, 'PB', '$163M', false, 0, 1, 28, '4x'),
    ('powerball',      '2026-03-05', '10:59 PM ET', '#1,843', ARRAY[11,24,36,47,63], 12, 'PB', '$142M', false, 0, 0, 22, '2x'),
    ('powerball',      '2026-03-01', '10:59 PM ET', '#1,842', ARRAY[8,19,31,45,57],   9, 'PB', '$118M', false, 0, 3, 41, '3x'),
    ('powerball',      '2026-02-26', '10:59 PM ET', '#1,841', ARRAY[14,27,39,52,66], 23, 'PB', '$98M',  false, 0, 0, 18, '2x'),
    ('powerball',      '2026-02-22', '10:59 PM ET', '#1,840', ARRAY[2,16,29,43,60],   5, 'PB', '$79M',  false, 0, 4, 55, '5x'),
    ('powerball',      '2026-02-17', '10:59 PM ET', '#1,839', ARRAY[20,32,44,55,68], 18, 'PB', '$63M',  false, 0, 1, 33, '3x'),
    ('powerball',      '2026-02-12', '10:59 PM ET', '#1,838', ARRAY[6,13,26,38,51],   2, 'PB', '$47M',  false, 0, 0, 24, '2x'),
    ('mega-millions',  '2026-03-14', '11:00 PM ET', '#1,621', ARRAY[7,19,34,47,63],  14, 'MB', '$312M', false, 0, 0, 31, null),
    ('mega-millions',  '2026-03-11', '11:00 PM ET', '#1,620', ARRAY[12,25,38,55,70],  9, 'MB', '$298M', false, 0, 0, 53, null),
    ('cash4life',      '2026-03-16', '9:00 PM ET',  null,     ARRAY[6,22,31,48,57],   3, 'CB', '$1K/day', false, 0, 0, 18, null),
    ('lucky-for-life', '2026-03-13', '10:35 PM ET', null,     ARRAY[4,17,29,36,43],  11, 'LB', '$1K/day', true, 1, 0, 22, null)
  ON CONFLICT (id) DO NOTHING;

  -- Number frequencies for Powerball
  INSERT INTO public.number_frequencies (game_id, number_value, frequency, temperature, last_drawn_draws_ago, draws_analyzed)
  VALUES
    ('powerball', 42, 47, 'hot',     1,  200), ('powerball', 17, 44, 'hot',     3,  200),
    ('powerball', 26, 43, 'hot',     2,  200), ('powerball', 53, 41, 'hot',     5,  200),
    ('powerball', 10, 40, 'hot',     4,  200), ('powerball', 4,  38, 'hot',     6,  200),
    ('powerball', 20, 37, 'hot',     7,  200), ('powerball', 32, 36, 'hot',     8,  200),
    ('powerball', 46, 35, 'hot',     9,  200), ('powerball', 58, 34, 'hot',     10, 200),
    ('powerball', 62, 33, 'hot',     11, 200), ('powerball', 65, 32, 'hot',     12, 200),
    ('powerball', 64,  9, 'cold',    31, 200), ('powerball', 3,  10, 'cold',    28, 200),
    ('powerball', 55, 11, 'cold',    22, 200), ('powerball', 22, 12, 'cold',    19, 200),
    ('powerball', 40, 12, 'cold',    17, 200), ('powerball', 11, 13, 'cold',    15, 200),
    ('powerball', 29, 14, 'cold',    14, 200), ('powerball', 35, 14, 'cold',    13, 200),
    ('powerball', 48, 15, 'cold',    12, 200), ('powerball', 68, 15, 'cold',    11, 200),
    ('powerball', 51, 25, 'overdue', 26, 200), ('powerball', 39, 24, 'overdue', 24, 200),
    ('powerball', 8,  22, 'overdue', 22, 200), ('powerball', 60, 21, 'overdue', 21, 200),
    ('powerball', 24, 20, 'overdue', 20, 200), ('powerball', 45, 19, 'overdue', 19, 200),
    ('powerball', 67, 18, 'overdue', 18, 200), ('powerball', 2,  17, 'overdue', 17, 200),
    ('powerball', 2,  17, 'overdue', 17, 200)
  ON CONFLICT (game_id, number_value) DO NOTHING;

  -- Number frequencies for Mega Millions
  INSERT INTO public.number_frequencies (game_id, number_value, frequency, temperature, last_drawn_draws_ago, draws_analyzed)
  VALUES
    ('mega-millions', 7,  45, 'hot',     1,  200), ('mega-millions', 14, 43, 'hot',     2,  200),
    ('mega-millions', 25, 42, 'hot',     3,  200), ('mega-millions', 31, 41, 'hot',     4,  200),
    ('mega-millions', 38, 40, 'hot',     5,  200), ('mega-millions', 45, 39, 'hot',     6,  200),
    ('mega-millions', 53, 38, 'hot',     7,  200), ('mega-millions', 60, 37, 'hot',     8,  200),
    ('mega-millions', 64, 36, 'hot',     9,  200), ('mega-millions', 70, 35, 'hot',     10, 200),
    ('mega-millions', 2,   8, 'cold',    30, 200), ('mega-millions', 9,   9, 'cold',    27, 200),
    ('mega-millions', 18, 10, 'cold',    24, 200), ('mega-millions', 27, 11, 'cold',    21, 200),
    ('mega-millions', 35, 12, 'cold',    18, 200), ('mega-millions', 43, 12, 'cold',    16, 200),
    ('mega-millions', 51, 13, 'cold',    14, 200), ('mega-millions', 57, 13, 'cold',    13, 200),
    ('mega-millions', 66, 14, 'cold',    12, 200),
    ('mega-millions', 5,  22, 'overdue', 25, 200), ('mega-millions', 12, 21, 'overdue', 23, 200),
    ('mega-millions', 19, 20, 'overdue', 21, 200), ('mega-millions', 28, 19, 'overdue', 20, 200),
    ('mega-millions', 36, 18, 'overdue', 19, 200), ('mega-millions', 44, 17, 'overdue', 18, 200),
    ('mega-millions', 52, 16, 'overdue', 17, 200), ('mega-millions', 58, 15, 'overdue', 16, 200)
  ON CONFLICT (game_id, number_value) DO NOTHING;

EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Mock data insertion failed: %', SQLERRM;
END $$;
