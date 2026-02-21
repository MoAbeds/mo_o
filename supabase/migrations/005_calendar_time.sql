-- 005_calendar_time.sql

CREATE TABLE IF NOT EXISTS public.events (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT,
  start_time        TIMESTAMPTZ NOT NULL,
  end_time          TIMESTAMPTZ NOT NULL,
  all_day           BOOLEAN NOT NULL DEFAULT FALSE,
  color             TEXT,
  type              TEXT NOT NULL DEFAULT 'event' CHECK (type IN ('event','meeting','reminder','block')),
  linked_task_id    UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  linked_contact_id UUID,
  is_recurring      BOOLEAN NOT NULL DEFAULT FALSE,
  rrule             TEXT,
  location          TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.time_entries (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id          UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  project_id       UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  description      TEXT,
  start_time       TIMESTAMPTZ NOT NULL,
  end_time         TIMESTAMPTZ,
  duration_seconds INT,
  tags             TEXT[] NOT NULL DEFAULT '{}',
  date             DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.time_goals (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id         UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  weekly_target_hours NUMERIC(5,2) NOT NULL,
  UNIQUE (user_id, project_id)
);

-- Indexes
CREATE INDEX idx_events_user_time ON public.events(user_id, start_time);
CREATE INDEX idx_time_entries_user_date ON public.time_entries(user_id, date DESC);

-- RLS
ALTER TABLE public.events       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_goals   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own events"       ON public.events       FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own time_entries" ON public.time_entries FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own time_goals"   ON public.time_goals   FOR ALL USING (auth.uid() = user_id);
