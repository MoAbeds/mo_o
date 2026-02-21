-- 008_health.sql

CREATE TABLE IF NOT EXISTS public.health_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  sleep_hours   NUMERIC(4,2),
  sleep_quality SMALLINT CHECK (sleep_quality BETWEEN 1 AND 5),
  mood          SMALLINT CHECK (mood BETWEEN 1 AND 5),
  energy        SMALLINT CHECK (energy BETWEEN 1 AND 5),
  stress        SMALLINT CHECK (stress BETWEEN 1 AND 5),
  weight_kg     NUMERIC(5,2),
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, log_date)
);

CREATE TABLE IF NOT EXISTS public.workouts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date         DATE NOT NULL DEFAULT CURRENT_DATE,
  type             TEXT NOT NULL CHECK (type IN ('gym','run','walk','yoga','sport','other')),
  duration_minutes INT NOT NULL,
  intensity        SMALLINT NOT NULL CHECK (intensity BETWEEN 1 AND 5),
  notes            TEXT
);

CREATE TABLE IF NOT EXISTS public.nutrition_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_type   TEXT NOT NULL CHECK (meal_type IN ('breakfast','lunch','dinner','snack')),
  description TEXT NOT NULL,
  calories    INT,
  notes       TEXT
);

-- Indexes
CREATE INDEX idx_health_logs_user_date ON public.health_logs(user_id, log_date DESC);
CREATE INDEX idx_workouts_user_date ON public.workouts(user_id, log_date DESC);

-- RLS
ALTER TABLE public.health_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own health_logs"    ON public.health_logs    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own workouts"       ON public.workouts       FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own nutrition_logs" ON public.nutrition_logs FOR ALL USING (auth.uid() = user_id);
