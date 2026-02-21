-- 002_finances.sql

CREATE TABLE IF NOT EXISTS public.expenses (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode               TEXT NOT NULL DEFAULT 'personal' CHECK (mode IN ('personal','business')),
  category           TEXT NOT NULL,
  sub_category       TEXT,
  amount             NUMERIC(10,2) NOT NULL,
  currency           TEXT NOT NULL DEFAULT 'USD',
  date               DATE NOT NULL DEFAULT CURRENT_DATE,
  title              TEXT NOT NULL,
  notes              TEXT,
  receipt_url        TEXT,
  payment_method     TEXT CHECK (payment_method IN ('card','cash','transfer','other')),
  is_recurring       BOOLEAN NOT NULL DEFAULT FALSE,
  recurring_interval TEXT CHECK (recurring_interval IN ('daily','weekly','monthly','yearly')),
  tags               TEXT[] NOT NULL DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.budgets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode          TEXT NOT NULL DEFAULT 'personal' CHECK (mode IN ('personal','business')),
  category      TEXT NOT NULL,
  monthly_limit NUMERIC(10,2) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, mode, category)
);

CREATE TABLE IF NOT EXISTS public.bills (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  amount              NUMERIC(10,2) NOT NULL,
  due_day             INT NOT NULL CHECK (due_day BETWEEN 1 AND 31),
  category            TEXT NOT NULL,
  mode                TEXT NOT NULL DEFAULT 'personal' CHECK (mode IN ('personal','business')),
  is_paid_this_month  BOOLEAN NOT NULL DEFAULT FALSE,
  next_due_date       DATE,
  auto_pay            BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.income (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source     TEXT NOT NULL,
  amount     NUMERIC(10,2) NOT NULL,
  date       DATE NOT NULL DEFAULT CURRENT_DATE,
  notes      TEXT,
  mode       TEXT NOT NULL DEFAULT 'business' CHECK (mode IN ('personal','business')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.net_worth_snapshots (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assets_total      NUMERIC(12,2) NOT NULL DEFAULT 0,
  liabilities_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  net_worth         NUMERIC(12,2) GENERATED ALWAYS AS (assets_total - liabilities_total) STORED,
  snapshot_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_expenses_user_date ON public.expenses(user_id, date DESC);
CREATE INDEX idx_expenses_mode ON public.expenses(user_id, mode);
CREATE INDEX idx_bills_user ON public.bills(user_id, next_due_date);
CREATE INDEX idx_income_user_date ON public.income(user_id, date DESC);

-- RLS
ALTER TABLE public.expenses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.income             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.net_worth_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own expenses"   ON public.expenses           FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own budgets"    ON public.budgets            FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own bills"      ON public.bills              FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own income"     ON public.income             FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own net_worth"  ON public.net_worth_snapshots FOR ALL USING (auth.uid() = user_id);
