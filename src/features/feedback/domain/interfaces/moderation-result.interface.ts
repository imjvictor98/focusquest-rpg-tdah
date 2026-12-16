import { ModerationRejectionReason } from '../enums/moderation-rejection-reason.enum';
import { ModerationSource } from '../enums/moderation-source.enum';
import { ModerationStatus } from '../enums/moderation-status.enum';
import { ModerationRuleTrace } from './moderation-rule-trace.interface';

export interface ModerationResult {
  status: ModerationStatus;
  rejectionReason: ModerationRejectionReason;
  score: number;
  source: ModerationSource;
  userMessage: string;
  traces: ModerationRuleTrace[];
}
