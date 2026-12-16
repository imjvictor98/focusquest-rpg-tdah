import {
  FEEDBACK_COOLDOWN_SECONDS,
  FEEDBACK_DUPLICATE_SIMILARITY_THRESHOLD,
} from '../../../domain/constants/feedback-rules.constants';
import { ModerationRejectionReason } from '../../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../../domain/enums/moderation-rule-decision.enum';
import { FeedbackDraft } from '../../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../../domain/interfaces/moderation-rule.interface';
import { computeJaccardSimilarity } from '../text-normalizer.util';

export class AntiAbuseGuardRule implements IModerationRule {
  public readonly name = 'AntiAbuseGuardRule';

  public evaluate(draft: FeedbackDraft, context: ModerationContext): ModerationRuleTrace {
    if (
      Number.isFinite(context.secondsSinceLastSubmission) &&
      context.secondsSinceLastSubmission < FEEDBACK_COOLDOWN_SECONDS
    ) {
      const remainingSeconds = Math.max(
        1,
        Math.ceil(FEEDBACK_COOLDOWN_SECONDS - context.secondsSinceLastSubmission)
      );
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.RATE_LIMITED,
        confidenceScore: 1.0,
        message: `Calma, herói! Aguarde ${remainingSeconds}s antes de enviar outro relato para evitar envios repetidos.`,
        details: {
          remainingSeconds,
          cooldownSeconds: FEEDBACK_COOLDOWN_SECONDS,
        },
      };
    }

    if (context.existingHashMatchCount > 0) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.DUPLICATE,
        confidenceScore: 1.0,
        message: 'Você já enviou um relato idêntico a este. O dev já recebeu e está acompanhando!',
        details: {
          exactHashMatches: context.existingHashMatchCount,
        },
      };
    }

    const combinedText = `${draft.title} ${draft.description}`;
    let maxSimilarity = 0;
    for (const previousText of context.recentSubmissionTexts) {
      const similarity = computeJaccardSimilarity(combinedText, previousText);
      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
      }
    }

    if (maxSimilarity >= FEEDBACK_DUPLICATE_SIMILARITY_THRESHOLD) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.DUPLICATE,
        confidenceScore: Number(maxSimilarity.toFixed(3)),
        message: 'Esse relato é muito parecido com um envio recente seu. Se for outro problema, detalhe o que mudou.',
        details: {
          similarity: Number(maxSimilarity.toFixed(3)),
          threshold: FEEDBACK_DUPLICATE_SIMILARITY_THRESHOLD,
        },
      };
    }

    return {
      ruleName: this.name,
      decision: ModerationRuleDecision.PASSED,
      rejectionReason: ModerationRejectionReason.NONE,
      confidenceScore: 1.0,
      message: 'Envio único e dentro do ritmo esperado.',
      details: {
        maxSimilarity: Number(maxSimilarity.toFixed(3)),
      },
    };
  }
}
