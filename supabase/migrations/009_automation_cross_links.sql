-- 009_automation.sql

CREATE TABLE IF NOT EXISTS public.automations (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  trigger_type   TEXT NOT NULL,
  trigger_config JSONB NOT NULL DEFAULT '{}',
  action_type    TEXT NOT NULL,
  action_config  JSONB NOT NULL DEFAULT '{}',
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  last_run_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.automation_logs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id  UUID NOT NULL REFERENCES public.automations(id) ON DELETE CASCADE,
  triggered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result         TEXT NOT NULL CHECK (result IN ('success','error')),
  error          TEXT
);

-- 010_cross_links.sql tables combined for efficiency

CREATE TABLE IF NOT EXISTS public.entity_links (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id   UUID NOT NULL,
  target_type TEXT NOT NULL,
  target_id   UUID NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, source_type, source_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  link_url   TEXT,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- System settings table (for internal API keys etc.)
CREATE TABLE IF NOT EXISTS public.system_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_automations_user ON public.automations(user_id, is_active);
CREATE INDEX idx_entity_links_source ON public.entity_links(user_id, source_type, source_id);
CREATE INDEX idx_entity_links_target ON public.entity_links(user_id, target_type, target_id);
CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);

-- RLS
ALTER TABLE public.automations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_links    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own automations"  ON public.automations     FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own automation_logs" ON public.automation_logs FOR ALL
  USING (auth.uid() = (SELECT user_id FROM public.automations WHERE id = automation_id));
CREATE POLICY "Own entity_links" ON public.entity_links    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own notifications" ON public.notifications  FOR ALL USING (auth.uid() = user_id);
