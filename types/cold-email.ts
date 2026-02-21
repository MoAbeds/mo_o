// ============================================================
// APEX OS — Cold Email Platform Types
// ============================================================

export type CampaignStatus =
  | "draft"
  | "active"
  | "paused"
  | "completed"
  | "archived";
export type SendStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "opened"
  | "clicked"
  | "bounced"
  | "failed";
export type ContactStatus2 =
  | "pending"
  | "scheduled"
  | "active"
  | "completed"
  | "unsubscribed"
  | "bounced";
export type EmailProvider = "resend" | "smtp" | "sendgrid";
export type TemplateCategory = "outbound" | "follow_up" | "nurture";
export type TemplateTone = "professional" | "casual" | "bold" | "friendly";
export type StepCondition = "always" | "not_opened" | "not_replied" | "clicked";
export type SentimentType =
  | "positive"
  | "neutral"
  | "negative"
  | "meeting_request"
  | "not_interested";
export type JobStatus = "pending" | "processing" | "done" | "failed";

export interface EmailAccount {
  id: string;
  user_id: string;
  name: string;
  from_name: string;
  from_email: string;
  provider: EmailProvider;
  api_key: string | null;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_username: string | null;
  smtp_password: string | null;
  is_default: boolean;
  daily_limit: number;
  is_verified: boolean;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  user_id: string;
  name: string;
  subject: string;
  body_html: string;
  body_text: string | null;
  category: TemplateCategory;
  tags: string[];
  variables: string[];
  tone: TemplateTone;
  is_ai_generated: boolean;
  open_rate: number | null;
  reply_rate: number | null;
  click_rate: number | null;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  email_account_id: string | null;
  daily_limit: number;
  timezone: string;
  send_on_weekends: boolean;
  send_hours_start: number;
  send_hours_end: number;
  track_opens: boolean;
  track_clicks: boolean;
  total_contacts: number;
  total_sent: number;
  total_opened: number;
  total_clicked: number;
  total_replied: number;
  total_bounced: number;
  total_unsubscribed: number;
  created_at: string;
  updated_at: string;
  // Joined
  sequences?: CampaignSequence[];
}

export interface CampaignSequence {
  id: string;
  campaign_id: string;
  step_number: number;
  template_id: string | null;
  subject: string;
  body_html: string;
  body_text: string | null;
  delay_days: number;
  delay_hours: number;
  condition: StepCondition;
  created_at: string;
}

export interface ContactList {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  source: string;
  contact_count: number;
  tags: string[];
  created_at: string;
}

export interface ContactListMember {
  id: string;
  list_id: string;
  contact_id: string;
  added_at: string;
  // Joined CRM contact info
  contact?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    company: string | null;
    title: string | null;
    avatar_url: string | null;
  };
}

export interface CampaignContact {
  id: string;
  campaign_id: string;
  contact_id: string | null;
  list_id: string | null;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  title: string | null;
  website: string | null;
  linkedin_url: string | null;
  pain_points: string | null;
  icebreaker: string | null;
  custom_variables: Record<string, string>;
  status: ContactStatus2;
  current_step: number;
  voice_note_url: string | null;
  video_url: string | null;
  enrolled_at: string;
  last_contacted_at: string | null;
  replied_at: string | null;
  unsubscribed_at: string | null;
}

export interface EmailSend {
  id: string;
  campaign_id: string;
  campaign_contact_id: string;
  sequence_step_id: string | null;
  to_email: string;
  from_email: string;
  subject: string;
  body_html: string;
  personalized_body: string | null;
  message_id: string | null;
  status: SendStatus;
  opened_at: string | null;
  clicked_at: string | null;
  bounced_at: string | null;
  bounce_reason: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface EmailReply {
  id: string;
  campaign_id: string;
  campaign_contact_id: string;
  email_send_id: string | null;
  from_email: string;
  from_name: string | null;
  subject: string;
  body_text: string | null;
  body_html: string | null;
  received_at: string;
  sentiment: SentimentType | null;
  is_read: boolean;
  is_replied: boolean;
  thread_id: string | null;
  crm_contact_id: string | null;
  created_at: string;
  // Joined
  campaign?: Pick<Campaign, "id" | "name">;
  campaign_contact?: Pick<
    CampaignContact,
    "email" | "first_name" | "last_name" | "company"
  >;
}

export interface VoiceGenerationJob {
  id: string;
  campaign_contact_id: string;
  script: string;
  voice_id: string;
  status: JobStatus;
  output_url: string | null;
  duration_seconds: number | null;
  cost_credits: number | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface VideoGenerationJob {
  id: string;
  campaign_contact_id: string;
  script: string;
  avatar_id: string;
  template_id: string | null;
  status: JobStatus;
  output_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  error: string | null;
  heygen_video_id: string | null;
  created_at: string;
  completed_at: string | null;
}
