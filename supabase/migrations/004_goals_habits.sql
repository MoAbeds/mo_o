-- 004_goals_habits.sql

CREATE TABLE IF NOT EXISTS public.goals (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  category         TEXT NOT NULL DEFAULT 'personal' CHECK (category IN ('personal','business','health','financial')),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','abandoned')),
  target_date      DATE,
  progress_percent INT NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  color            TEXT NOT NULL DEFAULT '#f59e0b',
  icon             TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.milestones (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id      UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  due_date     DATE,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.habits (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id                UUID REFERENCES public.goals(id) ON DELETE SET NULL,
  title                  TEXT NOT NULL,
  description            TEXT,
  frequency              TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily','weekly','specific_days')),
  specific_days          INT[] NOT NULL DEFAULT '{}',
  target_count_per_period INT NOT NULL DEFAULT 1,
  color                  TEXT NOT NULL DEFAULT '#f59e0b',
  icon                   TEXT,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id    UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
  count       INT NOT NULL DEFAULT 1,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (habit_id, logged_date)
);

CREATE TABLE IF NOT EXISTS public.habit_streaks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id          UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  current_streak    INT NOT NULL DEFAULT 0,
  longest_streak    INT NOT NULL DEFAULT 0,
  last_logged_date  DATE,
  UNIQUE (habit_id)
);

-- Indexes
CREATE INDEX idx_goals_user ON public.goals(user_id, status);
CREATE INDEX idx_habits_user ON public.habits(user_id, is_active);
CREATE INDEX idx_habit_logs_date ON public.habit_logs(habit_id, logged_date DESC);

-- RLS
ALTER TABLE public.goals        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own goals"      ON public.goals        FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own milestones" ON public.milestones   FOR ALL
  USING (auth.uid() = (SELECT user_id FROM public.goals WHERE id = goal_id));
CREATE POLICY "Own habits"     ON public.habits       FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own habit_logs" ON public.habit_logs   FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own habit_streaks" ON public.habit_streaks FOR ALL
  USING (auth.uid() = (SELECT user_id FROM public.habits WHERE id = habit_id));
