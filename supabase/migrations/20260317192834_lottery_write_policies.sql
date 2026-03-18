-- Allow service role to write to all lottery tables (for live data sync API route)
-- Also add unique constraint on draw_results(game_id, draw_date) for upsert support

-- Unique constraint for upsert on draw_results
CREATE UNIQUE INDEX IF NOT EXISTS idx_draw_results_game_date
  ON public.draw_results (game_id, draw_date);

-- draw_results write policy
DROP POLICY IF EXISTS "service_role_write_draw_results" ON public.draw_results;
CREATE POLICY "service_role_write_draw_results" ON public.draw_results
FOR ALL TO service_role USING (true) WITH CHECK (true);

-- jackpot_snapshots write policy
DROP POLICY IF EXISTS "service_role_write_jackpot_snapshots" ON public.jackpot_snapshots;
CREATE POLICY "service_role_write_jackpot_snapshots" ON public.jackpot_snapshots
FOR ALL TO service_role USING (true) WITH CHECK (true);

-- number_frequencies write policy
DROP POLICY IF EXISTS "service_role_write_number_frequencies" ON public.number_frequencies;
CREATE POLICY "service_role_write_number_frequencies" ON public.number_frequencies
FOR ALL TO service_role USING (true) WITH CHECK (true);

-- lottery_games write policy
DROP POLICY IF EXISTS "service_role_write_lottery_games" ON public.lottery_games;
CREATE POLICY "service_role_write_lottery_games" ON public.lottery_games
FOR ALL TO service_role USING (true) WITH CHECK (true);
