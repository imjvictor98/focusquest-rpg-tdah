import { ModerationRejectionReason } from '../enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../enums/moderation-rule-decision.enum';

export interface ModerationRuleTrace {
  ruleName: string;
  decision: ModerationRuleDecision;
  rejectionReason: ModerationRejectionReason;
  confidenceScore: number;
  message: string;
  details: Record<string, string | number | boolean>;
}
