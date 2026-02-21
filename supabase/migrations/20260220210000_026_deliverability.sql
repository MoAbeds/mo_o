-- Deliverability Engine Schema
CREATE TABLE email_warmup_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_account_id UUID REFERENCES email_accounts(id) ON DELETE CASCADE UNIQUE,
  is_active BOOLEAN DEFAULT false,
  warmup_day INTEGER DEFAULT 1,
  daily_limit INTEGER DEFAULT 5,
  target_limit INTEGER DEFAULT 50,
  ramp_up_days INTEGER DEFAULT 28,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE domain_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  domain VARCHAR NOT NULL,
  -- DNS checks
  spf_valid BOOLEAN,
  spf_record TEXT,
  dkim_valid BOOLEAN,
  dkim_selector VARCHAR,
  dmarc_valid BOOLEAN,
  dmarc_record TEXT,
  -- Blacklist checks
  blacklisted_on TEXT[],
  -- Inbox placement
  gmail_placement VARCHAR,
  outlook_placement VARCHAR,
  -- Score
  overall_score INTEGER,
  checked_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE email_warmup_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE domain_health_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own warmup accounts"
  ON email_warmup_accounts FOR ALL
  USING (email_account_id IN (SELECT id FROM email_accounts WHERE user_id = auth.uid() OR shares_workspace_with(user_id)));

CREATE POLICY "Users can manage their domain health checks"
  ON domain_health_checks FOR ALL
  USING (user_id = auth.uid() OR shares_workspace_with(user_id));
