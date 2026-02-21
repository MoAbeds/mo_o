-- Forecasting Schema
CREATE TABLE revenue_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  period VARCHAR NOT NULL,
  year INTEGER NOT NULL,
  month INTEGER,
  quarter INTEGER,
  target_revenue DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE deal_probability_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  stage VARCHAR NOT NULL,
  close_probability DECIMAL(5,2) NOT NULL,
  avg_days_in_stage INTEGER NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, stage)
);

-- RLS
ALTER TABLE revenue_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_probability_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their revenue targets"
  ON revenue_targets FOR ALL
  USING (user_id = auth.uid() OR shares_workspace_with(user_id));

CREATE POLICY "Users can manage their deal priorities"
  ON deal_probability_config FOR ALL
  USING (user_id = auth.uid() OR shares_workspace_with(user_id));

-- Trigger to create default probabilities for new users
CREATE OR REPLACE FUNCTION public.create_default_deal_probabilities()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
  VALUES 
    (NEW.id, 'lead', 10.00, 14),
    (NEW.id, 'qualified', 30.00, 7),
    (NEW.id, 'proposal', 50.00, 5),
    (NEW.id, 'negotiation', 75.00, 10),
    (NEW.id, 'won', 100.00, 0),
    (NEW.id, 'lost', 0.00, 0);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach to auth.users (Assuming this happens on signup, but we can also manually seed for existing)
-- Since we can't easily iterate all existing users in a migration perfectly without knowing auth schema,
-- we'll just insert defaults for all existing profiles:
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'lead', 10.00, 14 FROM public.profiles;
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'qualified', 30.00, 7 FROM public.profiles;
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'proposal', 50.00, 5 FROM public.profiles;
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'negotiation', 75.00, 10 FROM public.profiles;
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'won', 100.00, 0 FROM public.profiles;
INSERT INTO public.deal_probability_config (user_id, stage, close_probability, avg_days_in_stage)
SELECT id, 'lost', 0.00, 0 FROM public.profiles;
