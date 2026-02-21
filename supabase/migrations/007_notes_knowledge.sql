-- 007_notes_knowledge.sql

CREATE TABLE IF NOT EXISTS public.note_pages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL DEFAULT 'Untitled',
  content         JSONB,
  cover_image_url TEXT,
  icon            TEXT,
  parent_page_id  UUID REFERENCES public.note_pages(id) ON DELETE SET NULL,
  is_pinned       BOOLEAN NOT NULL DEFAULT FALSE,
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  tags            TEXT[] NOT NULL DEFAULT '{}',
  word_count      INT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.note_tags (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name    TEXT NOT NULL,
  color   TEXT NOT NULL DEFAULT '#ec4899',
  UNIQUE (user_id, name)
);

-- Full-text search on notes
ALTER TABLE public.note_pages ADD COLUMN IF NOT EXISTS fts tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title,'') || ' ' ||
    coalesce(content::text,''))
  ) STORED;
CREATE INDEX idx_note_pages_fts ON public.note_pages USING GIN(fts);

-- Updated_at trigger
CREATE TRIGGER set_note_pages_updated_at BEFORE UPDATE ON public.note_pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Indexes
CREATE INDEX idx_note_pages_user ON public.note_pages(user_id, updated_at DESC);
CREATE INDEX idx_note_pages_parent ON public.note_pages(parent_page_id);

-- RLS
ALTER TABLE public.note_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_tags  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own note_pages" ON public.note_pages FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own note_tags"  ON public.note_tags  FOR ALL USING (auth.uid() = user_id);
