import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../domain/enums/moderation-rule-decision.enum';
import { ModerationSource } from '../../domain/enums/moderation-source.enum';
import { ModerationStatus } from '../../domain/enums/moderation-status.enum';
import { FeedbackDraft } from '../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../domain/interfaces/moderation-context.interface';
import { ModerationResult } from '../../domain/interfaces/moderation-result.interface';
import { ModerationRuleTrace } from '../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../domain/interfaces/moderation-rule.interface';
import { IModerationService } from '../../domain/interfaces/moderation-service.interface';

export class CompositeModerationService implements IModerationService {
  constructor(private readonly rules: readonly IModerationRule[]) {}

  public moderate(draft: FeedbackDraft, context: ModerationContext): ModerationResult {
    const traces: ModerationRuleTrace[] = [];

    for (const rule of this.rules) {
      const trace = rule.evaluate(draft, context);
      traces.push(trace);

      if (trace.decision === ModerationRuleDecision.REJECTED) {
        return {
          status: ModerationStatus.REJECTED,
          rejectionReason: trace.rejectionReason,
          score: Number((1 - trace.confidenceScore).toFixed(3)),
          source: ModerationSource.HEURISTIC,
          userMessage: trace.message,
          traces,
        };
      }
    }

    const totalConfidence = traces.reduce((sum, trace) => sum + trace.confidenceScore, 0);
    const averageScore =
      traces.length > 0 ? Number((totalConfidence / traces.length).toFixed(3)) : 1.0;

    return {
      status: ModerationStatus.APPROVED,
      rejectionReason: ModerationRejectionReason.NONE,
      score: averageScore,
      source: ModerationSource.HEURISTIC,
      userMessage: 'Relato validado! Obrigado por ajudar a evoluir o FocusQuest RPG.',
      traces,
    };
  }
}
