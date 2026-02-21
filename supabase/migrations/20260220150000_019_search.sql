-- Migration 019_search.sql
-- Setting up global full-text search capability using PostgreSQL tsvector and GIN indices

-- 1. Add search_vector columns to searchable tables
ALTER TABLE public.note_pages ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS search_vector tsvector;
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- 2. Create GIN indices for fast full-text querying
CREATE INDEX IF NOT EXISTS notes_search_idx ON public.note_pages USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS tasks_search_idx ON public.tasks USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS contacts_search_idx ON public.contacts USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS deals_search_idx ON public.deals USING GIN (search_vector);

-- 3. Create Trigger Functions to automatically update the search_vector
-- Notes Trigger
CREATE OR REPLACE FUNCTION public.notes_search_vector_trigger() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.content::text, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tsvectorupdate_notes
    BEFORE INSERT OR UPDATE ON public.note_pages
    FOR EACH ROW EXECUTE PROCEDURE public.notes_search_vector_trigger();

-- Tasks Trigger
CREATE OR REPLACE FUNCTION public.tasks_search_vector_trigger() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tsvectorupdate_tasks
    BEFORE INSERT OR UPDATE ON public.tasks
    FOR EACH ROW EXECUTE PROCEDURE public.tasks_search_vector_trigger();

-- Contacts Trigger
CREATE OR REPLACE FUNCTION public.contacts_search_vector_trigger() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.first_name, '') || ' ' || coalesce(NEW.last_name, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.email, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.company, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'C') ||
        setweight(to_tsvector('english', coalesce(NEW.notes, '')), 'D');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tsvectorupdate_contacts
    BEFORE INSERT OR UPDATE ON public.contacts
    FOR EACH ROW EXECUTE PROCEDURE public.contacts_search_vector_trigger();

-- Deals Trigger
CREATE OR REPLACE FUNCTION public.deals_search_vector_trigger() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(NEW.expected_revenue::text, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tsvectorupdate_deals
    BEFORE INSERT OR UPDATE ON public.deals
    FOR EACH ROW EXECUTE PROCEDURE public.deals_search_vector_trigger();


-- 4. Backfill existing records to populate the search_vector
UPDATE public.note_pages SET title = title; -- Dummy update to trigger the function
UPDATE public.tasks SET title = title;
UPDATE public.contacts SET first_name = first_name;
UPDATE public.deals SET title = title;

-- 5. Create Recent Searches Table
CREATE TABLE IF NOT EXISTS public.recent_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    clicked_item_id UUID,     -- Optional reference to what was actually clicked
    clicked_item_type TEXT,   -- 'note', 'task', 'contact', 'deal'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on Recent Searches
ALTER TABLE public.recent_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own recent searches" 
    ON public.recent_searches
    FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- 6. Note Search with Headline RPC
-- Returns notes matching the search vector along with a highlighted snippet of the content
CREATE OR REPLACE FUNCTION search_notes_with_headline(search_query text, usr_id uuid)
RETURNS TABLE (
    id uuid,
    title text,
    icon text,
    updated_at timestamptz,
    headline text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        n.id,
        n.title,
        n.icon,
        n.updated_at,
        ts_headline('english', COALESCE(n.content::text, ''), to_tsquery('english', search_query), 'StartSel=<mark>, StopSel=</mark>, MaxWords=15, MinWords=5') AS headline
    FROM public.note_pages n
    WHERE n.user_id = usr_id
      AND n.search_vector @@ to_tsquery('english', search_query)
    ORDER BY ts_rank(n.search_vector, to_tsquery('english', search_query)) DESC
    LIMIT 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

