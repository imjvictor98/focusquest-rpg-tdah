export interface DbContributorProgressRow {
  user_id: string;
  approved_count: number | string;
  rejected_count: number | string;
  total_feedback_xp: number | string;
  total_feedback_coins: number | string;
  contributor_tier: string;
  daily_rewarded_count: number | string;
  daily_window_date: string;
  last_submission_at: string | Date;
  updated_at: string | Date;
}
