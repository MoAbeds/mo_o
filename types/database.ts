// ============================================================
// APEX OS — Full TypeScript Database Types
// Auto-generated from Supabase schema
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// ─── Enums ───────────────────────────────────────────────────────────────────

export type TaskStatus =
  | "todo"
  | "in_progress"
  | "in_review"
  | "done"
  | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type ProjectStatus = "active" | "archived" | "completed";
export type GoalStatus = "active" | "completed" | "abandoned";
export type GoalCategory = "personal" | "business" | "health" | "financial";
export type HabitFrequency = "daily" | "weekly" | "specific_days";
export type DealStage =
  | "lead"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";
export type ContactStatus = "prospect" | "lead" | "client" | "churned";
export type EventType = "event" | "meeting" | "reminder" | "block";
export type ActivityType = "call" | "email" | "meeting" | "note" | "demo";
export type WorkoutType = "gym" | "run" | "walk" | "yoga" | "sport" | "other";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type PaymentMethod = "card" | "cash" | "transfer" | "other";
export type ExpenseMode = "personal" | "business";
export type RecurringInterval = "daily" | "weekly" | "monthly" | "yearly";
export type NotificationStatus = "unread" | "read";
export type EntityType =
  | "task"
  | "expense"
  | "note"
  | "contact"
  | "goal"
  | "deal"
  | "event"
  | "project";

// ─── Core ────────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  avatar_url: string | null;
  timezone: string;
  currency: string;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: "dark" | "light" | "system";
  sidebar_collapsed: boolean;
  active_module: string | null;
  notification_prefs: Json;
  widget_order: string[];
  created_at: string;
  updated_at: string;
}

// ─── Finances ────────────────────────────────────────────────────────────────

export interface Expense {
  id: string;
  user_id: string;
  mode: ExpenseMode;
  category: string;
  sub_category: string | null;
  amount: number;
  currency: string;
  date: string;
  title: string;
  notes: string | null;
  receipt_url: string | null;
  payment_method: PaymentMethod | null;
  is_recurring: boolean;
  recurring_interval: RecurringInterval | null;
  tags: string[];
  created_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  mode: ExpenseMode;
  category: string;
  monthly_limit: number;
  created_at: string;
}

export interface Bill {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_day: number;
  category: string;
  mode: ExpenseMode;
  is_paid_this_month: boolean;
  next_due_date: string | null;
  auto_pay: boolean;
  created_at: string;
}

export interface Income {
  id: string;
  user_id: string;
  source: string;
  amount: number;
  date: string;
  notes: string | null;
  mode: ExpenseMode;
  created_at: string;
}

export interface NetWorthSnapshot {
  id: string;
  user_id: string;
  assets_total: number;
  liabilities_total: number;
  net_worth: number;
  snapshot_date: string;
  created_at: string;
}

// ─── Tasks & Projects ────────────────────────────────────────────────────────

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  status: ProjectStatus;
  mode: ExpenseMode;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  due_time: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  assignee_note: string | null;
  tags: string[];
  position: number;
  parent_task_id: string | null;
  assigned_to_user_id: string | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  project?: Project;
  subtasks?: Task[];
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface Sprint {
  id: string;
  project_id: string;
  name: string;
  start_date: string;
  end_date: string;
  goal: string | null;
  status: "planned" | "active" | "completed";
}

// ─── Goals & Habits ──────────────────────────────────────────────────────────

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: GoalCategory;
  status: GoalStatus;
  target_date: string | null;
  progress_percent: number;
  color: string;
  icon: string | null;
  created_at: string;
  // Joined
  milestones?: Milestone[];
  habits?: Habit[];
}

export interface Milestone {
  id: string;
  goal_id: string;
  title: string;
  due_date: string | null;
  completed_at: string | null;
}

export interface Habit {
  id: string;
  user_id: string;
  goal_id: string | null;
  title: string;
  description: string | null;
  frequency: HabitFrequency;
  specific_days: number[];
  target_count_per_period: number;
  color: string;
  icon: string | null;
  is_active: boolean;
  created_at: string;
  // Joined
  streak?: HabitStreak;
  logs?: HabitLog[];
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  logged_date: string;
  count: number;
  notes: string | null;
  created_at: string;
}

export interface HabitStreak {
  id: string;
  habit_id: string;
  current_streak: number;
  longest_streak: number;
  last_logged_date: string | null;
}

// ─── Calendar & Time ─────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  all_day: boolean;
  color: string | null;
  type: EventType;
  linked_task_id: string | null;
  linked_contact_id: string | null;
  is_recurring: boolean;
  rrule: string | null;
  location: string | null;
  created_at: string;
}

export interface TimeEntry {
  id: string;
  user_id: string;
  task_id: string | null;
  project_id: string | null;
  description: string | null;
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  tags: string[];
  date: string;
  created_at: string;
  // Joined
  task?: Task;
  project?: Project;
}

// ─── CRM ─────────────────────────────────────────────────────────────────────

export interface Contact {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  linkedin_url: string | null;
  avatar_url: string | null;
  timezone: string | null;
  working_hours_start: string | null;
  working_hours_end: string | null;
  tags: string[];
  source: string | null;
  status: ContactStatus;
  notes: string | null;
  created_at: string;
}

export interface Deal {
  id: string;
  user_id: string;
  contact_id: string;
  title: string;
  value: number;
  currency: string;
  stage: DealStage;
  probability_percent: number;
  expected_close_date: string | null;
  actual_close_date: string | null;
  notes: string | null;
  assigned_to_user_id: string | null;
  created_at: string;
  // Joined
  contact?: Contact;
}

export interface Activity {
  id: string;
  user_id: string;
  contact_id: string;
  deal_id: string | null;
  type: ActivityType;
  title: string;
  notes: string | null;
  completed_at: string | null;
  due_at: string | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  user_id: string;
  contact_id: string;
  deal_id: string | null;
  due_date: string;
  title: string;
  is_completed: boolean;
  created_at: string;
  // Joined
  contact?: Contact;
  deal?: Deal;
}

// ─── Notes & Knowledge ───────────────────────────────────────────────────────

export interface NotePage {
  id: string;
  user_id: string;
  title: string;
  content: Json | null;
  cover_image_url: string | null;
  icon: string | null;
  parent_page_id: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  tags: string[];
  word_count: number;
  created_at: string;
  updated_at: string;
  // Joined
  children?: NotePage[];
}

export interface NoteTag {
  id: string;
  user_id: string;
  name: string;
  color: string;
}

// ─── Health ──────────────────────────────────────────────────────────────────

export interface HealthLog {
  id: string;
  user_id: string;
  log_date: string;
  sleep_hours: number | null;
  sleep_quality: number | null; // 1-5
  mood: number | null; // 1-5
  energy: number | null; // 1-5
  stress: number | null; // 1-5
  weight_kg: number | null;
  notes: string | null;
  created_at: string;
}

export interface Workout {
  id: string;
  user_id: string;
  log_date: string;
  type: WorkoutType;
  duration_minutes: number;
  intensity: number; // 1-5
  notes: string | null;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  log_date: string;
  meal_type: MealType;
  description: string;
  calories: number | null;
  notes: string | null;
}

// ─── Automation ──────────────────────────────────────────────────────────────

export interface Automation {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_config: Json;
  actions: Json;
  status: "active" | "inactive" | "error";
  run_count: number;
  last_run_at: string | null;
  created_at: string;
}

export interface AutomationLog {
  id: string;
  automation_id: string;
  status: "success" | "error";
  error_message: string | null;
  execution_time_ms: number | null;
  created_at: string;
  // Joined
  automation?: Pick<Automation, "name">;
}

// ─── Email Integration ───────────────────────────────────────────────────────

export interface EmailConnection {
  id: string;
  user_id: string;
  email_address: string;
  access_token: string | null; // Encrypted
  refresh_token: string | null; // Encrypted
  token_expires_at: string | null;
  history_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmailThread {
  id: string;
  user_id: string;
  connection_id: string;
  thread_id: string;
  subject: string | null;
  contact_id: string | null;
  deal_id: string | null;
  last_message_at: string | null;
  snippet: string | null;
  is_unread: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailRule {
  id: string;
  user_id: string;
  name: string;
  condition_type: string;
  condition_value: string;
  action_type: string;
  action_config: Json;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}

// ─── Teams & Workspaces ──────────────────────────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  plan: string;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string | null;
  role: "owner" | "admin" | "member" | "viewer";
  invited_email: string | null;
  invite_token: string | null;
  invite_accepted: boolean;
  joined_at: string | null;
  created_at: string;
  // Joined
  workspace?: Workspace;
  user?: Profile;
}

export interface ModulePermission {
  id: string;
  workspace_id: string;
  member_id: string;
  module: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

// ─── Forecasting ─────────────────────────────────────────────────────────────

export interface RevenueTarget {
  id: string;
  user_id: string;
  period: string; // 'monthly' | 'quarterly' | 'annual'
  year: number;
  month: number | null;
  quarter: number | null;
  target_revenue: number;
  created_at: string;
}

export interface DealProbabilityConfig {
  id: string;
  user_id: string;
  stage: string;
  close_probability: number;
  avg_days_in_stage: number;
  updated_at: string;
}

// ─── Deliverability ──────────────────────────────────────────────────────────

export interface EmailWarmupAccount {
  id: string;
  email_account_id: string;
  is_active: boolean;
  warmup_day: number;
  daily_limit: number;
  target_limit: number;
  ramp_up_days: number;
  created_at: string;
}

export interface DomainHealthCheck {
  id: string;
  user_id: string;
  domain: string;
  spf_valid: boolean | null;
  spf_record: string | null;
  dkim_valid: boolean | null;
  dkim_selector: string | null;
  dmarc_valid: boolean | null;
  dmarc_record: string | null;
  blacklisted_on: string[] | null;
  gmail_placement: string | null;
  outlook_placement: string | null;
  overall_score: number | null;
  checked_at: string;
}

// ─── Enterprise Security ─────────────────────────────────────────────────────

export interface User2FA {
  id: string;
  user_id: string;
  is_enabled: boolean;
  secret_key: string;
  backup_codes: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_token: string;
  ip_address: string | null;
  user_agent: string | null;
  last_active_at: string;
  expires_at: string;
  is_revoked: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  table_name: string | null;
  record_id: string | null;
  old_data: any | null;
  new_data: any | null;
  ip_address: string | null;
  created_at: string;
}

export interface ApiKey {
  id: string;
  user_id: string;
  name: string;
  key_hash: string;
  prefix: string;
  scopes: string[] | null;
  last_used_at: string | null;
  expires_at: string | null;
  is_revoked: boolean;
  created_at: string;
}

// ─── Focus & Strategy ────────────────────────────────────────────────────────

export interface SmartReminder {
  id: string;
  user_id: string;
  type: "task_due" | "follow_up" | "habit" | "bill" | "custom";
  linked_module: string | null;
  linked_id: string | null;
  title: string;
  remind_at: string;
  snooze_until: string | null;
  recur_pattern: any | null;
  escalation_rules: any | null;
  priority: "low" | "normal" | "high";
  is_done: boolean;
  times_snoozed: number;
  created_at: string;
}

export interface FocusSession {
  id: string;
  user_id: string;
  task_id: string | null;
  type: "work" | "break" | "long_break";
  duration_min: number;
  completed: boolean;
  started_at: string;
  ended_at: string | null;
  created_at: string;
}

export interface QuarterlyTheme {
  id: string;
  user_id: string;
  year: number;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  theme: string;
  description: string | null;
  color: string | null;
  created_at: string;
}

export interface Objective {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  quarter: string | null;
  year: number | null;
  status: "active" | "completed" | "archived";
  color: string | null;
  created_at: string;
}

export interface KeyResult {
  id: string;
  objective_id: string;
  user_id: string;
  title: string;
  metric_type: "number" | "percent" | "boolean" | "currency" | null;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  goal_id: string | null;
  confidence: number;
  status: "on_track" | "at_risk" | "off_track" | "done";
  created_at: string;
}

// ─── API & Webhooks ────────────────────────────────────────────────────────

export interface Webhook {
  id: string;
  user_id: string;
  name: string;
  url: string;
  events: string[];
  secret: string;
  is_active: boolean;
  last_triggered_at: string | null;
  failure_count: number;
  created_at: string;
}

export interface WebhookDelivery {
  id: string;
  webhook_id: string;
  event: string;
  payload: any;
  response_status: number | null;
  response_body: string | null;
  duration_ms: number | null;
  delivered_at: string | null;
  next_retry_at: string | null;
}

export interface BackupJob {
  id: string;
  user_id: string;
  type: "manual" | "scheduled";
  status: "pending" | "running" | "complete" | "failed";
  file_url: string | null;
  file_size: number | null;
  tables_backed_up: string[] | null;
  record_counts: any | null;
  error: string | null;
  started_at: string | null;
  completed_at: string | null;
  expires_at: string | null;
  created_at: string;
}

// ─── Cross-links ─────────────────────────────────────────────────────────────

export interface EntityLink {
  id: string;
  user_id: string;
  source_type: EntityType;
  source_id: string;
  target_type: EntityType;
  target_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

// ─── Database type (for Supabase generics) ───────────────────────────────────

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile>;
        Update: Partial<Profile>;
      };
      user_settings: {
        Row: UserSettings;
        Insert: Partial<UserSettings>;
        Update: Partial<UserSettings>;
      };
      expenses: {
        Row: Expense;
        Insert: Omit<Expense, "id" | "created_at">;
        Update: Partial<Expense>;
      };
      budgets: {
        Row: Budget;
        Insert: Omit<Budget, "id" | "created_at">;
        Update: Partial<Budget>;
      };
      bills: {
        Row: Bill;
        Insert: Omit<Bill, "id" | "created_at">;
        Update: Partial<Bill>;
      };
      income: {
        Row: Income;
        Insert: Omit<Income, "id" | "created_at">;
        Update: Partial<Income>;
      };
      net_worth_snapshots: {
        Row: NetWorthSnapshot;
        Insert: Omit<NetWorthSnapshot, "id" | "created_at">;
        Update: Partial<NetWorthSnapshot>;
      };
      projects: {
        Row: Project;
        Insert: Omit<Project, "id" | "created_at">;
        Update: Partial<Project>;
      };
      tasks: {
        Row: Task;
        Insert: Omit<Task, "id" | "created_at">;
        Update: Partial<Task>;
      };
      task_comments: {
        Row: TaskComment;
        Insert: Omit<TaskComment, "id" | "created_at">;
        Update: Partial<TaskComment>;
      };
      sprints: {
        Row: Sprint;
        Insert: Omit<Sprint, "id">;
        Update: Partial<Sprint>;
      };
      goals: {
        Row: Goal;
        Insert: Omit<Goal, "id" | "created_at">;
        Update: Partial<Goal>;
      };
      milestones: {
        Row: Milestone;
        Insert: Omit<Milestone, "id">;
        Update: Partial<Milestone>;
      };
      habits: {
        Row: Habit;
        Insert: Omit<Habit, "id" | "created_at">;
        Update: Partial<Habit>;
      };
      habit_logs: {
        Row: HabitLog;
        Insert: Omit<HabitLog, "id" | "created_at">;
        Update: Partial<HabitLog>;
      };
      habit_streaks: {
        Row: HabitStreak;
        Insert: Omit<HabitStreak, "id">;
        Update: Partial<HabitStreak>;
      };
      events: {
        Row: CalendarEvent;
        Insert: Omit<CalendarEvent, "id" | "created_at">;
        Update: Partial<CalendarEvent>;
      };
      time_entries: {
        Row: TimeEntry;
        Insert: Omit<TimeEntry, "id" | "created_at">;
        Update: Partial<TimeEntry>;
      };
      contacts: {
        Row: Contact;
        Insert: Omit<Contact, "id" | "created_at">;
        Update: Partial<Contact>;
      };
      deals: {
        Row: Deal;
        Insert: Omit<Deal, "id" | "created_at">;
        Update: Partial<Deal>;
      };
      activities: {
        Row: Activity;
        Insert: Omit<Activity, "id" | "created_at">;
        Update: Partial<Activity>;
      };
      follow_ups: {
        Row: FollowUp;
        Insert: Omit<FollowUp, "id" | "created_at">;
        Update: Partial<FollowUp>;
      };
      note_pages: {
        Row: NotePage;
        Insert: Omit<NotePage, "id" | "created_at" | "updated_at">;
        Update: Partial<NotePage>;
      };
      note_tags: {
        Row: NoteTag;
        Insert: Omit<NoteTag, "id">;
        Update: Partial<NoteTag>;
      };
      health_logs: {
        Row: HealthLog;
        Insert: Omit<HealthLog, "id" | "created_at">;
        Update: Partial<HealthLog>;
      };
      workouts: {
        Row: Workout;
        Insert: Omit<Workout, "id">;
        Update: Partial<Workout>;
      };
      nutrition_logs: {
        Row: NutritionLog;
        Insert: Omit<NutritionLog, "id">;
        Update: Partial<NutritionLog>;
      };
      automations: {
        Row: Automation;
        Insert: Omit<Automation, "id" | "created_at">;
        Update: Partial<Automation>;
      };
      automation_logs: {
        Row: AutomationLog;
        Insert: Omit<AutomationLog, "id">;
        Update: Partial<AutomationLog>;
      };
      email_connections: {
        Row: EmailConnection;
        Insert: Omit<EmailConnection, "id" | "created_at" | "updated_at">;
        Update: Partial<EmailConnection>;
      };
      email_threads: {
        Row: EmailThread;
        Insert: Omit<EmailThread, "id" | "created_at" | "updated_at">;
        Update: Partial<EmailThread>;
      };
      email_rules: {
        Row: EmailRule;
        Insert: Omit<EmailRule, "id" | "created_at" | "updated_at">;
        Update: Partial<EmailRule>;
      };
      workspaces: {
        Row: Workspace;
        Insert: Omit<Workspace, "id" | "created_at">;
        Update: Partial<Workspace>;
      };
      workspace_members: {
        Row: WorkspaceMember;
        Insert: Omit<WorkspaceMember, "id" | "created_at">;
        Update: Partial<WorkspaceMember>;
      };
      module_permissions: {
        Row: ModulePermission;
        Insert: Omit<ModulePermission, "id">;
        Update: Partial<ModulePermission>;
      };
      revenue_targets: {
        Row: RevenueTarget;
        Insert: Omit<RevenueTarget, "id" | "created_at">;
        Update: Partial<RevenueTarget>;
      };
      deal_probability_config: {
        Row: DealProbabilityConfig;
        Insert: Omit<DealProbabilityConfig, "id">;
        Update: Partial<DealProbabilityConfig>;
      };
      email_warmup_accounts: {
        Row: EmailWarmupAccount;
        Insert: Omit<EmailWarmupAccount, "id" | "created_at">;
        Update: Partial<EmailWarmupAccount>;
      };
      domain_health_checks: {
        Row: DomainHealthCheck;
        Insert: Omit<DomainHealthCheck, "id" | "checked_at">;
        Update: Partial<DomainHealthCheck>;
      };
      user_2fa: {
        Row: User2FA;
        Insert: Omit<User2FA, "id" | "created_at" | "updated_at">;
        Update: Partial<User2FA>;
      };
      user_sessions: {
        Row: UserSession;
        Insert: Omit<UserSession, "id" | "created_at">;
        Update: Partial<UserSession>;
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at">;
        Update: Partial<AuditLog>;
      };
      api_keys: {
        Row: ApiKey;
        Insert: Omit<ApiKey, "id" | "created_at">;
        Update: Partial<ApiKey>;
      };
      entity_links: {
        Row: EntityLink;
        Insert: Omit<EntityLink, "id" | "created_at">;
        Update: Partial<EntityLink>;
      };
      notifications: {
        Row: Notification;
        Insert: Omit<Notification, "id" | "created_at">;
        Update: Partial<Notification>;
      };
      smart_reminders: {
        Row: SmartReminder;
        Insert: Omit<SmartReminder, "id" | "created_at">;
        Update: Partial<SmartReminder>;
      };
      focus_sessions: {
        Row: FocusSession;
        Insert: Omit<FocusSession, "id" | "created_at">;
        Update: Partial<FocusSession>;
      };
      quarterly_themes: {
        Row: QuarterlyTheme;
        Insert: Omit<QuarterlyTheme, "id" | "created_at">;
        Update: Partial<QuarterlyTheme>;
      };
      objectives: {
        Row: Objective;
        Insert: Omit<Objective, "id" | "created_at">;
        Update: Partial<Objective>;
      };
      key_results: {
        Row: KeyResult;
        Insert: Omit<KeyResult, "id" | "created_at">;
        Update: Partial<KeyResult>;
      };
      webhooks: {
        Row: Webhook;
        Insert: Omit<Webhook, "id" | "created_at">;
        Update: Partial<Webhook>;
      };
      webhook_deliveries: {
        Row: WebhookDelivery;
        Insert: Omit<WebhookDelivery, "id">;
        Update: Partial<WebhookDelivery>;
      };
      backup_jobs: {
        Row: BackupJob;
        Insert: Omit<BackupJob, "id" | "created_at">;
        Update: Partial<BackupJob>;
      };
      [key: string]: { Row: any; Insert: any; Update: any };
    };
  };
};
