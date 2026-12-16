export interface ModerationContext {
  userId: string;
  contentHash: string;
  existingHashMatchCount: number;
  recentSubmissionTexts: string[];
  secondsSinceLastSubmission: number;
}
