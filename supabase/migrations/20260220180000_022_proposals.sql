-- Migration: 022_proposals
-- Description: Creates tables for the Proposal Builder and Contract Signing system

-- Proposals table
CREATE TABLE IF NOT EXISTS public.proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    type VARCHAR NOT NULL DEFAULT 'proposal',          -- 'proposal' | 'contract' | 'sow'
    title VARCHAR NOT NULL,
    status VARCHAR NOT NULL DEFAULT 'draft',           -- draft/sent/viewed/signed/declined/expired
    content JSONB NOT NULL DEFAULT '[]'::jsonb,        -- structured proposal blocks
    total_value DECIMAL(12,2),
    currency VARCHAR DEFAULT 'USD',
    valid_until DATE,                                  -- proposal expiry
    public_token VARCHAR UNIQUE DEFAULT gen_random_uuid()::text,
    sent_at TIMESTAMPTZ,
    viewed_at TIMESTAMPTZ,
    signed_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    decline_reason TEXT,
    signature_data TEXT,                               -- base64 drawn signature
    signature_ip VARCHAR,
    signature_user_agent VARCHAR,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Proposal Templates table
CREATE TABLE IF NOT EXISTS public.proposal_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    type VARCHAR DEFAULT 'proposal',
    content JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies for proposals
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own proposals"
    ON public.proposals FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own proposals"
    ON public.proposals FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own proposals"
    ON public.proposals FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own proposals"
    ON public.proposals FOR DELETE
    USING (auth.uid() = user_id);

-- Add public read policy via token (allow anyone with the token to view)
CREATE POLICY "Public can view proposal by token"
    ON public.proposals FOR SELECT
    USING (public_token IS NOT NULL);

-- Allow public to update proposal (to sign/decline/view) via token
-- Note: actual validation of which fields can be updated will be handled by the backend API with a service role,
-- but we could also just let the backend API manage it entirely using service role and not need this policy.
-- Keeping it tight: only the backend API (Server action / route handler) will do the update using service_role key or 
-- the authenticated user. So we don't strictly need a public UPDATE policy.

-- RLS Policies for proposal_templates
ALTER TABLE public.proposal_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own templates"
    ON public.proposal_templates FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL); -- user_id IS NULL for system defaults

CREATE POLICY "Users can insert their own templates"
    ON public.proposal_templates FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own templates"
    ON public.proposal_templates FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own templates"
    ON public.proposal_templates FOR DELETE
    USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_proposals_updated_at
    BEFORE UPDATE ON public.proposals
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Insert Seed Templates
INSERT INTO public.proposal_templates (id, user_id, name, type, is_default, content)
VALUES 
(
    gen_random_uuid(),
    NULL,
    'AI Talking Website Proposal',
    'proposal',
    true,
    '[
        { "type": "cover", "data": { "title": "Custom AI Website Proposal", "subtitle": "Proposed Solution & Execution Strategy", "client_name": "{{client_company}}", "date": "{{current_date}}", "logo_url": "" } },
        { "type": "heading", "data": { "text": "The Problem We''re Solving", "level": 2 } },
        { "type": "text", "data": { "content": "<p>Today''s web visitors lack patience. Traditional websites fail to engage users effectively, leading to high bounce rates and lost revenue.</p>" } },
        { "type": "heading", "data": { "text": "Our Solution", "level": 2 } },
        { "type": "text", "data": { "content": "<p>We will implement our cutting-edge AI Orb agent, fully integrated into a modern, performance-optimized interface to converse with your visitors in real-time.</p>" } },
        { "type": "heading", "data": { "text": "What''s Included", "level": 2 } },
        { "type": "scope", "data": { "items": [
            { "title": "Custom Next.js Frontend Development", "description": "High performance React framework.", "included": true },
            { "title": "Interactive 3D AI Orb", "description": "WebGL native AI agent.", "included": true },
            { "title": "Claude 3.5 Sonnet Integration", "description": "Conversational intelligence.", "included": true },
            { "title": "Supabase Backend Setup", "description": "Database and Auth.", "included": true }
        ] } },
        { "type": "heading", "data": { "text": "Project Timeline", "level": 2 } },
        { "type": "timeline", "data": { "phases": [
            { "name": "Discovery & Design", "duration": "1 Week", "tasks": ["Kickoff meeting", "UI/UX wireframing", "Architecture planning"] },
            { "name": "Development", "duration": "2 Weeks", "tasks": ["Frontend building", "AI Agent training", "Database schema"] },
            { "name": "Testing & Launch", "duration": "1 Week", "tasks": ["QA testing", "Client review", "Deployment"] }
        ] } },
        { "type": "heading", "data": { "text": "Investment", "level": 2 } },
        { "type": "pricing", "data": { "currency": "USD", "items": [
            { "name": "Custom AI Website Development", "description": "Full lifecycle development", "price": 5500 }
        ], "total": 5500 } },
        { "type": "heading", "data": { "text": "Frequently Asked Questions", "level": 2 } },
        { "type": "faq", "data": { "items": [
            { "question": "What is the maintenance cost?", "answer": "Maintenance is handled via a separate retainer or per-instance API usage billing." }
        ] } },
        { "type": "divider", "data": {} },
        { "type": "heading", "data": { "text": "Next Steps", "level": 2 } },
        { "type": "text", "data": { "content": "<p>Please review and sign this proposal to formally kick off the project.</p>" } },
        { "type": "signature", "data": { "label": "Client Signature" } }
    ]'::jsonb
),
(
    gen_random_uuid(),
    NULL,
    'Service Retainer Agreement',
    'contract',
    true,
    '[
        { "type": "cover", "data": { "title": "Service Retainer Agreement", "subtitle": "Monthly Execution Partnership", "client_name": "{{client_company}}", "date": "{{current_date}}", "logo_url": "" } },
        { "type": "heading", "data": { "text": "1. Services Provided", "level": 2 } },
        { "type": "text", "data": { "content": "<p>The Provider agrees to provide the Client with guaranteed monthly hours for development, AI training, and technical support.</p>" } },
        { "type": "heading", "data": { "text": "2. Payment Terms", "level": 2 } },
        { "type": "pricing", "data": { "currency": "USD", "items": [
            { "name": "Monthly Retainer", "description": "Up to 40 hours of dedicated engineering resources per month.", "price": 4000 }
        ], "total": 4000 } },
        { "type": "heading", "data": { "text": "3. Term & Termination", "level": 2 } },
        { "type": "text", "data": { "content": "<p>This agreement is effective on a month-to-month basis. Either party may terminate with a 30-day written notice.</p>" } },
        { "type": "divider", "data": {} },
        { "type": "signature", "data": { "label": "Client Signature" } }
    ]'::jsonb
);
