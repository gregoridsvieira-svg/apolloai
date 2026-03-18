-- Fix draw_results unique constraint to support Pick3/Pick4 multiple draws per day
-- The existing idx_draw_results_game_date only covers (game_id, draw_date)
-- but Pick3/Pick4 have midday + evening draws on the same date.
-- We replace it with a composite index on (game_id, draw_date, draw_time).

-- Drop the old unique index that blocks multiple draws per day
DROP INDEX IF EXISTS public.idx_draw_results_game_date;

-- Create a new unique index that allows multiple draws per day (differentiated by draw_time)
-- For games with one draw/day (Powerball, MM, Cash4Life), draw_time is consistent.
-- For Pick3/Pick4, midday vs evening draw_time makes each row unique.
CREATE UNIQUE INDEX IF NOT EXISTS idx_draw_results_game_date_time
  ON public.draw_results (game_id, draw_date, COALESCE(draw_time, ''));

-- Also ensure the service_role can write to draw_results (re-assert in case of policy drift)
DROP POLICY IF EXISTS "service_role_write_draw_results" ON public.draw_results;
CREATE POLICY "service_role_write_draw_results" ON public.draw_results
FOR ALL TO service_role USING (true) WITH CHECK (true);
