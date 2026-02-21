-- =============================================================================
-- Migration: 029_focus_strategy.sql
-- Description: Adds tables for Smart Reminders, Pomodoro Focus, and OKR Roadmap
-- =============================================================================

-- 1. Smart Reminders
CREATE TABLE public.smart_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type VARCHAR NOT NULL, -- 'task_due', 'follow_up', 'habit', 'bill', 'custom'
    linked_module VARCHAR,
    linked_id UUID,
    title TEXT NOT NULL,
    remind_at TIMESTAMPTZ NOT NULL,
    snooze_until TIMESTAMPTZ,
    recur_pattern JSONB,
    escalation_rules JSONB,
    priority VARCHAR DEFAULT 'normal',
    is_done BOOLEAN DEFAULT false,
    times_snoozed INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_smart_reminders_user_id ON public.smart_reminders(user_id);
CREATE INDEX idx_smart_reminders_remind_at ON public.smart_reminders(remind_at) WHERE is_done = false;

ALTER TABLE public.smart_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own smart reminders"
    ON public.smart_reminders FOR ALL
    USING (auth.uid() = user_id);

-- 2. Focus Sessions (Pomodoro)
CREATE TABLE public.focus_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    type VARCHAR NOT NULL, -- 'work', 'break', 'long_break'
    duration_min INTEGER NOT NULL,
    completed BOOLEAN DEFAULT false,
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_focus_sessions_user_id ON public.focus_sessions(user_id);
CREATE INDEX idx_focus_sessions_started_at ON public.focus_sessions(started_at);

ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own focus sessions"
    ON public.focus_sessions FOR ALL
    USING (auth.uid() = user_id);

-- 3. Quarterly Themes
CREATE TABLE public.quarterly_themes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    quarter VARCHAR NOT NULL, -- 'Q1', 'Q2', 'Q3', 'Q4'
    theme VARCHAR NOT NULL,
    description TEXT,
    color VARCHAR,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_quarterly_themes_user_id ON public.quarterly_themes(user_id);

ALTER TABLE public.quarterly_themes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own quarterly themes"
    ON public.quarterly_themes FOR ALL
    USING (auth.uid() = user_id);

-- 4. Objectives (OKRs)
CREATE TABLE public.objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR NOT NULL,
    description TEXT,
    quarter VARCHAR,
    year INTEGER,
    status VARCHAR DEFAULT 'active', -- 'active', 'completed', 'archived'
    color VARCHAR,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_objectives_user_id ON public.objectives(user_id);

ALTER TABLE public.objectives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own objectives"
    ON public.objectives FOR ALL
    USING (auth.uid() = user_id);

-- 5. Key Results (OKRs)
CREATE TABLE public.key_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    objective_id UUID NOT NULL REFERENCES public.objectives(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR NOT NULL,
    metric_type VARCHAR, -- 'number', 'percent', 'boolean', 'currency'
    target_value DECIMAL(12,2),
    current_value DECIMAL(12,2) DEFAULT 0,
    unit VARCHAR,
    goal_id UUID REFERENCES public.goals(id) ON DELETE SET NULL,
    confidence INTEGER DEFAULT 50, -- 0-100
    status VARCHAR DEFAULT 'on_track', -- 'on_track', 'at_risk', 'off_track', 'done'
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_key_results_objective_id ON public.key_results(objective_id);
CREATE INDEX idx_key_results_user_id ON public.key_results(user_id);

ALTER TABLE public.key_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own key results"
    ON public.key_results FOR ALL
    USING (auth.uid() = user_id);
