-- 003_tasks_projects.sql

CREATE TABLE IF NOT EXISTS public.projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  color       TEXT NOT NULL DEFAULT '#3b82f6',
  icon        TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived','completed')),
  mode        TEXT NOT NULL DEFAULT 'business' CHECK (mode IN ('personal','business')),
  start_date  DATE,
  end_date    DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id        UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  title             TEXT NOT NULL,
  description       TEXT,
  status            TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','in_review','done','cancelled')),
  priority          TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  due_date          DATE,
  due_time          TIME,
  estimated_minutes INT,
  actual_minutes    INT,
  assignee_note     TEXT,
  tags              TEXT[] NOT NULL DEFAULT '{}',
  position          INT NOT NULL DEFAULT 0,
  parent_task_id    UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id    UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sprints (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  goal       TEXT,
  status     TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','active','completed'))
);

-- Indexes
CREATE INDEX idx_tasks_user ON public.tasks(user_id, status);
CREATE INDEX idx_tasks_project ON public.tasks(project_id);
CREATE INDEX idx_tasks_due ON public.tasks(user_id, due_date);
CREATE INDEX idx_tasks_parent ON public.tasks(parent_task_id);
CREATE INDEX idx_projects_user ON public.projects(user_id);

-- RLS
ALTER TABLE public.projects      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sprints       ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own projects" ON public.projects FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own tasks"    ON public.tasks    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own task_comments" ON public.task_comments FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Own sprints"       ON public.sprints       FOR ALL
  USING (auth.uid() = (SELECT user_id FROM public.projects WHERE id = project_id));
