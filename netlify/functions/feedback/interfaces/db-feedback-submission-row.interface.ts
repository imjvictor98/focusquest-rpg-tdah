export interface DbFeedbackSubmissionRow {
  id: string;
  user_id: string;
  category: string;
  app_area: string;
  title: string;
  description: string;
  content_hash: string;
  moderation_status: string;
  rejection_reason: string;
  moderation_score: string | number;
  moderation_source: string;
  issue_resolution_status: string;
  reward_grant_status: string;
  xp_awarded: number | string;
  coins_awarded: number | string;
  applied_tier: string;
  created_at: string | Date;
  updated_at: string | Date;
}
