-- ============================================================
-- APEX OS — Cold Email Platform
-- Migration: 010_cold_email.sql
-- ============================================================

-- Email sending accounts / SMTP configs
CREATE TABLE IF NOT EXISTS email_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    from_name TEXT NOT NULL,
    from_email TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'resend', -- resend | smtp | sendgrid
    api_key TEXT,
    smtp_host TEXT,
    smtp_port INT,
    smtp_username TEXT,
    smtp_password TEXT,
    is_default BOOLEAN NOT NULL DEFAULT false,
    daily_limit INT NOT NULL DEFAULT 500,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Email templates
CREATE TABLE IF NOT EXISTS email_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT,
    category TEXT NOT NULL DEFAULT 'outbound', -- outbound | follow_up | nurture
    tags TEXT[] NOT NULL DEFAULT '{}',
    variables TEXT[] NOT NULL DEFAULT '{}', -- e.g. ['first_name','company','pain_point']
    tone TEXT NOT NULL DEFAULT 'professional', -- professional | casual | bold | friendly
    is_ai_generated BOOLEAN NOT NULL DEFAULT false,
    open_rate NUMERIC(5,2),
    reply_rate NUMERIC(5,2),
    click_rate NUMERIC(5,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'draft', -- draft | active | paused | completed | archived
    email_account_id UUID REFERENCES email_accounts(id),
    daily_limit INT NOT NULL DEFAULT 50,
    timezone TEXT NOT NULL DEFAULT 'UTC',
    send_on_weekends BOOLEAN NOT NULL DEFAULT false,
    send_hours_start INT NOT NULL DEFAULT 9,  -- hour 0-23
    send_hours_end INT NOT NULL DEFAULT 17,
    track_opens BOOLEAN NOT NULL DEFAULT true,
    track_clicks BOOLEAN NOT NULL DEFAULT true,
    -- Stats (denormalized for fast reads)
    total_contacts INT NOT NULL DEFAULT 0,
    total_sent INT NOT NULL DEFAULT 0,
    total_opened INT NOT NULL DEFAULT 0,
    total_clicked INT NOT NULL DEFAULT 0,
    total_replied INT NOT NULL DEFAULT 0,
    total_bounced INT NOT NULL DEFAULT 0,
    total_unsubscribed INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campaign sequences (multi-step drip)
CREATE TABLE IF NOT EXISTS campaign_sequences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    step_number INT NOT NULL DEFAULT 1,
    template_id UUID REFERENCES email_templates(id),
    subject TEXT NOT NULL,
    body_html TEXT NOT NULL,
    body_text TEXT,
    delay_days INT NOT NULL DEFAULT 0, -- days after previous step
    delay_hours INT NOT NULL DEFAULT 0,
    condition TEXT NOT NULL DEFAULT 'always', -- always | not_opened | not_replied | clicked
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Contact lists
CREATE TABLE IF NOT EXISTS contact_lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    source TEXT NOT NULL DEFAULT 'manual', -- manual | csv_import | crm_sync | ai_enriched
    contact_count INT NOT NULL DEFAULT 0,
    tags TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campaign contacts (envelope: which contacts are in which campaign)
CREATE TABLE IF NOT EXISTS campaign_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    list_id UUID REFERENCES contact_lists(id) ON DELETE SET NULL,
    -- Contact snapshot (in case contact changes or isn't in CRM)
    email TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    company TEXT,
    title TEXT,
    website TEXT,
    linkedin_url TEXT,
    -- Personalization fields (AI-enriched)
    pain_points TEXT,
    icebreaker TEXT,
    custom_variables JSONB NOT NULL DEFAULT '{}',
    -- Status tracking
    status TEXT NOT NULL DEFAULT 'pending', -- pending | scheduled | active | completed | unsubscribed | bounced
    current_step INT NOT NULL DEFAULT 0,
    -- Voice/video assets
    voice_note_url TEXT,
    video_url TEXT,
    -- Timestamps
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_contacted_at TIMESTAMPTZ,
    replied_at TIMESTAMPTZ,
    unsubscribed_at TIMESTAMPTZ
);

-- Individual email sends
CREATE TABLE IF NOT EXISTS email_sends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    campaign_contact_id UUID NOT NULL REFERENCES campaign_contacts(id) ON DELETE CASCADE,
    sequence_step_id UUID REFERENCES campaign_sequences(id),
    to_email TEXT NOT NULL,
    from_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_html TEXT NOT NULL,
    personalized_body TEXT, -- final AI-personalized version
    message_id TEXT, -- provider message ID for tracking
    status TEXT NOT NULL DEFAULT 'queued', -- queued | sent | delivered | opened | clicked | bounced | failed
    -- Metrics
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    bounced_at TIMESTAMPTZ,
    bounce_reason TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Replies inbox
CREATE TABLE IF NOT EXISTS email_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    campaign_contact_id UUID NOT NULL REFERENCES campaign_contacts(id) ON DELETE CASCADE,
    email_send_id UUID REFERENCES email_sends(id) ON DELETE SET NULL,
    from_email TEXT NOT NULL,
    from_name TEXT,
    subject TEXT NOT NULL,
    body_text TEXT,
    body_html TEXT,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sentiment TEXT, -- positive | neutral | negative | meeting_request | not_interested
    is_read BOOLEAN NOT NULL DEFAULT false,
    is_replied BOOLEAN NOT NULL DEFAULT false,
    thread_id TEXT,
    crm_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ElevenLabs voice generation jobs
CREATE TABLE IF NOT EXISTS voice_generation_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_contact_id UUID NOT NULL REFERENCES campaign_contacts(id) ON DELETE CASCADE,
    script TEXT NOT NULL,
    voice_id TEXT NOT NULL DEFAULT 'rachel',
    status TEXT NOT NULL DEFAULT 'pending', -- pending | processing | done | failed
    output_url TEXT,
    duration_seconds INT,
    cost_credits INT,
    error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- HeyGen video generation jobs
CREATE TABLE IF NOT EXISTS video_generation_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_contact_id UUID NOT NULL REFERENCES campaign_contacts(id) ON DELETE CASCADE,
    script TEXT NOT NULL,
    avatar_id TEXT NOT NULL DEFAULT 'default',
    template_id TEXT,
    status TEXT NOT NULL DEFAULT 'pending', -- pending | processing | done | failed
    output_url TEXT,
    thumbnail_url TEXT,
    duration_seconds INT,
    error TEXT,
    heygen_video_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- ─── RLS Policies ─────────────────────────────────────────────────────────────
ALTER TABLE email_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sends ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_generation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_generation_jobs ENABLE ROW LEVEL SECURITY;

-- Simple user-owns-all policies
DO $$ DECLARE tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['email_accounts','email_templates','campaigns','contact_lists'] LOOP
        EXECUTE format('CREATE POLICY "%s_user" ON %s FOR ALL USING (user_id = auth.uid())', tbl, tbl);
    END LOOP;
END $$;

CREATE POLICY "campaign_sequences_user" ON campaign_sequences FOR ALL
    USING (campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid()));
CREATE POLICY "campaign_contacts_user" ON campaign_contacts FOR ALL
    USING (campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid()));
CREATE POLICY "email_sends_user" ON email_sends FOR ALL
    USING (campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid()));
CREATE POLICY "email_replies_user" ON email_replies FOR ALL
    USING (campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid()));
CREATE POLICY "voice_jobs_user" ON voice_generation_jobs FOR ALL
    USING (campaign_contact_id IN (SELECT id FROM campaign_contacts WHERE campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid())));
CREATE POLICY "video_jobs_user" ON video_generation_jobs FOR ALL
    USING (campaign_contact_id IN (SELECT id FROM campaign_contacts WHERE campaign_id IN (SELECT id FROM campaigns WHERE user_id = auth.uid())));

-- ─── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_campaigns_user ON campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_contacts_campaign ON campaign_contacts(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_contacts_status ON campaign_contacts(status);
CREATE INDEX IF NOT EXISTS idx_email_sends_campaign ON email_sends(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_sends_status ON email_sends(status);
CREATE INDEX IF NOT EXISTS idx_email_replies_campaign ON email_replies(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_replies_read ON email_replies(is_read);
CREATE INDEX IF NOT EXISTS idx_email_templates_user ON email_templates(user_id);
