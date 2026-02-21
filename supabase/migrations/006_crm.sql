-- 006_crm.sql

CREATE TABLE IF NOT EXISTS public.contacts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name   TEXT NOT NULL,
  last_name    TEXT,
  company      TEXT,
  email        TEXT,
  phone        TEXT,
  website      TEXT,
  linkedin_url TEXT,
  avatar_url   TEXT,
  tags         TEXT[] NOT NULL DEFAULT '{}',
  source       TEXT,
  status       TEXT NOT NULL DEFAULT 'prospect' CHECK (status IN ('prospect','lead','client','churned')),
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.deals (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_id          UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  value               NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency            TEXT NOT NULL DEFAULT 'USD',
  stage               TEXT NOT NULL DEFAULT 'lead' CHECK (stage IN ('lead','qualified','proposal','negotiation','won','lost')),
  probability_percent INT NOT NULL DEFAULT 10 CHECK (probability_percent BETWEEN 0 AND 100),
  expected_close_date DATE,
  actual_close_date   DATE,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activities (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_id   UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  deal_id      UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  type         TEXT NOT NULL CHECK (type IN ('call','email','meeting','note','demo')),
  title        TEXT NOT NULL,
  notes        TEXT,
  completed_at TIMESTAMPTZ,
  due_at       TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.follow_ups (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contact_id   UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  deal_id      UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  due_date     DATE NOT NULL,
  title        TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_contacts_user ON public.contacts(user_id, status);
CREATE INDEX idx_contacts_email ON public.contacts(user_id, email);
CREATE INDEX idx_deals_user_stage ON public.deals(user_id, stage);
CREATE INDEX idx_deals_contact ON public.deals(contact_id);
CREATE INDEX idx_activities_contact ON public.activities(contact_id, created_at DESC);
CREATE INDEX idx_follow_ups_due ON public.follow_ups(user_id, due_date, is_completed);

-- Full-text search on contacts
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS fts tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(first_name,'') || ' ' || coalesce(last_name,'') || ' ' ||
    coalesce(company,'') || ' ' || coalesce(email,''))
  ) STORED;
CREATE INDEX idx_contacts_fts ON public.contacts USING GIN(fts);

-- RLS
ALTER TABLE public.contacts  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own contacts"   ON public.contacts   FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own deals"      ON public.deals      FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own activities" ON public.activities FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own follow_ups" ON public.follow_ups FOR ALL USING (auth.uid() = user_id);
