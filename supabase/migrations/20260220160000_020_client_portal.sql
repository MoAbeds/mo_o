-- Migration: 020_client_portal
-- Description: Creates tables for the Client Portal feature (Access, Milestones, Deliverables, Messages)

-- 1. client_portal_access
CREATE TABLE IF NOT EXISTS public.client_portal_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    access_token TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, revoked
    expires_at TIMESTAMPTZ,
    last_accessed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_portal_per_deal UNIQUE(deal_id)
);

-- 2. project_milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'upcoming', -- upcoming, in_progress, completed
    due_date DATE,
    completed_at TIMESTAMPTZ,
    sort_order INTEGER DEFAULT 0,
    is_visible_to_client BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. project_deliverables
CREATE TABLE IF NOT EXISTS public.project_deliverables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_url TEXT,
    file_name VARCHAR(255),
    file_size BIGINT,
    type VARCHAR(50) NOT NULL DEFAULT 'file', -- file, link, note
    link_url TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'draft', -- draft, delivered, approved, revision_needed
    is_visible_to_client BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. client_messages
CREATE TABLE IF NOT EXISTS public.client_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    sender_type VARCHAR(50) NOT NULL, -- 'owner' | 'client'
    sender_name VARCHAR(255),
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.client_portal_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_messages ENABLE ROW LEVEL SECURITY;

-- Owner RLS Policies
CREATE POLICY "Users can manage portal access for their contacts" 
    ON public.client_portal_access FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can manage milestones for their deals" 
    ON public.project_milestones FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = project_milestones.deal_id
            AND deals.user_id = auth.uid()
        )
    ) 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = project_milestones.deal_id
            AND deals.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage deliverables for their deals" 
    ON public.project_deliverables FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = project_deliverables.deal_id
            AND deals.user_id = auth.uid()
        )
    ) 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = project_deliverables.deal_id
            AND deals.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage messages for their deals" 
    ON public.client_messages FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = client_messages.deal_id
            AND deals.user_id = auth.uid()
        )
    ) 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.deals
            WHERE deals.id = client_messages.deal_id
            AND deals.user_id = auth.uid()
        )
    );

-- Add updated_at triggers
CREATE TRIGGER update_client_portal_access_updated_at BEFORE UPDATE ON public.client_portal_access FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_project_milestones_updated_at BEFORE UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_project_deliverables_updated_at BEFORE UPDATE ON public.project_deliverables FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_client_messages_updated_at BEFORE UPDATE ON public.client_messages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Note: Client side will use a Service Role client or bypass RLS in edge APIs instead of complex public RLS matching tokens,
-- as generating the correct JWTs contextlessly for anonymous users is tricky over purely token logic without custom RPCs.
