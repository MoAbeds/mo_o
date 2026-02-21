-- Migration: 030_api_webhooks
-- Description: Creates outbound webhooks, delivery telemetry, and background ZIP export backup structures for APEX OS.

BEGIN;

-- 1. Webhooks
CREATE TABLE public.webhooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    url VARCHAR NOT NULL,
    events TEXT[] NOT NULL,
    secret VARCHAR NOT NULL,
    is_active BOOLEAN DEFAULT true,
    last_triggered_at TIMESTAMPTZ,
    failure_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Webhook Deliveries (Telemetry)
CREATE TABLE public.webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    webhook_id UUID NOT NULL REFERENCES public.webhooks(id) ON DELETE CASCADE,
    event VARCHAR NOT NULL,
    payload JSONB NOT NULL,
    response_status INTEGER,
    response_body TEXT,
    duration_ms INTEGER,
    delivered_at TIMESTAMPTZ,
    next_retry_at TIMESTAMPTZ
);

-- 3. Backup Jobs
CREATE TABLE public.backup_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR NOT NULL DEFAULT 'manual', -- 'manual' | 'scheduled'
    status VARCHAR DEFAULT 'pending', -- 'pending', 'running', 'complete', 'failed'
    file_url VARCHAR,
    file_size INTEGER,
    tables_backed_up TEXT[],
    record_counts JSONB,
    error TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Add indexes for fetching routines
CREATE INDEX idx_webhooks_user ON public.webhooks(user_id);
CREATE INDEX idx_webhooks_active ON public.webhooks(is_active) WHERE is_active = true;
CREATE INDEX idx_webhook_deliveries_webhook ON public.webhook_deliveries(webhook_id);
CREATE INDEX idx_webhook_deliveries_retry ON public.webhook_deliveries(next_retry_at) WHERE next_retry_at IS NOT NULL;
CREATE INDEX idx_backup_jobs_user ON public.backup_jobs(user_id);

-- RLS
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_jobs ENABLE ROW LEVEL SECURITY;

-- Policies for Webhooks
CREATE POLICY "Users can manage their Webhooks"
    ON public.webhooks
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Policies for Webhook Deliveries (Read-only for users usually, created via server)
CREATE POLICY "Users can view their Webhook Deliveries"
    ON public.webhook_deliveries
    FOR SELECT
    USING (webhook_id IN (SELECT id FROM public.webhooks WHERE user_id = auth.uid()));

-- Policies for Backup Jobs
CREATE POLICY "Users can manage their Backup Jobs"
    ON public.backup_jobs
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

COMMIT;
