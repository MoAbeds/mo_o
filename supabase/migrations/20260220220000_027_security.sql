-- Enterprise Security Schema
CREATE TABLE user_2fa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL UNIQUE,
  is_enabled BOOLEAN DEFAULT false,
  secret_key TEXT NOT NULL,
  backup_codes TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  session_token TEXT NOT NULL UNIQUE,
  ip_address TEXT,
  user_agent TEXT,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  is_revoked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users,
  action VARCHAR NOT NULL,
  table_name VARCHAR,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users NOT NULL,
  name VARCHAR NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  prefix VARCHAR(8) NOT NULL,
  scopes TEXT[] DEFAULT '{"read"}',
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_revoked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE user_2fa ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can fully manage their 2FA settings"
  ON user_2fa FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage their sessions"
  ON user_sessions FOR ALL
  USING (user_id = auth.uid());

-- Audit logs are strictly append-only by system, but users can VIEW their own logs.
-- A function triggers the inserts.
CREATE POLICY "Users can view their audit trail"
  ON audit_logs FOR SELECT
  USING (user_id = auth.uid() OR user_id IN (SELECT user_id FROM workspace_members WHERE workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid())));
-- Note: Insert policy is bypassed by SECURITY DEFINER functions or Admin keys.

CREATE POLICY "Users can manage their API keys"
  ON api_keys FOR ALL
  USING (user_id = auth.uid());
