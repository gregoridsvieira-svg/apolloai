-- Migration: Login history tracking and auto-generation counting
-- Timestamp: 20260318000000

-- 1. Create login_history table to track user login dates
CREATE TABLE IF NOT EXISTS public.login_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    login_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, login_date)
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON public.login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_login_history_login_date ON public.login_history(user_id, login_date DESC);

-- 3. Enable RLS
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
DROP POLICY IF EXISTS "users_manage_own_login_history" ON public.login_history;
CREATE POLICY "users_manage_own_login_history"
ON public.login_history
FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- 5. Function to record login and upsert today's date
CREATE OR REPLACE FUNCTION public.record_user_login(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.login_history (user_id, login_date)
    VALUES (p_user_id, CURRENT_DATE)
    ON CONFLICT (user_id, login_date) DO NOTHING;
END;
$$;

-- 6. Function to calculate login streak (consecutive days)
CREATE OR REPLACE FUNCTION public.get_login_streak(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    streak INTEGER := 0;
    check_date DATE := CURRENT_DATE;
    has_row BOOLEAN;
BEGIN
    LOOP
        SELECT EXISTS(
            SELECT 1 FROM public.login_history
            WHERE user_id = p_user_id AND login_date = check_date
        ) INTO has_row;

        EXIT WHEN NOT has_row;
        streak := streak + 1;
        check_date := check_date - INTERVAL '1 day';
    END LOOP;
    RETURN streak;
END;
$$;

-- 7. Function to increment total_generations atomically
CREATE OR REPLACE FUNCTION public.increment_user_generations(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO public.user_profiles (id, total_generations)
    VALUES (p_user_id, 1)
    ON CONFLICT (id) DO UPDATE
    SET total_generations = COALESCE(public.user_profiles.total_generations, 0) + 1,
        updated_at = CURRENT_TIMESTAMP;
END;
$$;
