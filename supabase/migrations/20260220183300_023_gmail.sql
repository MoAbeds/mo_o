-- Migration: 023_gmail
-- Description: Creates schemas for Gmail CRM Integration (OAuth connections, synced threads, automation rules)

-- Email Connections
CREATE TABLE IF NOT EXISTS public.email_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider VARCHAR NOT NULL DEFAULT 'gmail',
    email_address VARCHAR NOT NULL,
    access_token TEXT,              -- Encrypted in application logic
    refresh_token TEXT,             -- Encrypted in application logic
    token_expires_at TIMESTAMPTZ,
    history_id VARCHAR,             -- Gmail history ID for incremental sync
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, email_address)
);

-- Email Threads
CREATE TABLE IF NOT EXISTS public.email_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    connection_id UUID REFERENCES public.email_connections(id) ON DELETE CASCADE,
    thread_id VARCHAR NOT NULL,     -- Gmail thread ID
    subject VARCHAR,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
    last_message_at TIMESTAMPTZ,
    message_count INTEGER DEFAULT 1,
    is_unread BOOLEAN DEFAULT false,
    snippet TEXT,                   -- Preview of last message
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, thread_id)
);

-- Email Automation Rules
CREATE TABLE IF NOT EXISTS public.email_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    is_active BOOLEAN DEFAULT true,
    conditions JSONB NOT NULL,    -- e.g. { "from_tag": "client", "subject_contains": "urgent" }
    actions JSONB NOT NULL,       -- e.g. { "type": "create_task", "priority": "high", "due_days": 0 }
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- RLS Policies
ALTER TABLE public.email_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_rules ENABLE ROW LEVEL SECURITY;

-- Connections Policies
CREATE POLICY "Users can view own email connections"
    ON public.email_connections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email connections"
    ON public.email_connections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email connections"
    ON public.email_connections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own email connections"
    ON public.email_connections FOR DELETE USING (auth.uid() = user_id);

-- Threads Policies
CREATE POLICY "Users can view own email threads"
    ON public.email_threads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email threads"
    ON public.email_threads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email threads"
    ON public.email_threads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own email threads"
    ON public.email_threads FOR DELETE USING (auth.uid() = user_id);

-- Rules Policies
CREATE POLICY "Users can view own email rules"
    ON public.email_rules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email rules"
    ON public.email_rules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email rules"
    ON public.email_rules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own email rules"
    ON public.email_rules FOR DELETE USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_email_connections_updated_at
    BEFORE UPDATE ON public.email_connections
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER update_email_threads_updated_at
    BEFORE UPDATE ON public.email_threads
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER update_email_rules_updated_at
    BEFORE UPDATE ON public.email_rules
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
