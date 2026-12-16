import { FeedbackCategory } from '../../../domain/enums/feedback-category.enum';
import { ModerationRejectionReason } from '../../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../../domain/enums/moderation-rule-decision.enum';
import { FeedbackDraft } from '../../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../../domain/interfaces/moderation-rule.interface';

export class CategoryAndAreaRule implements IModerationRule {
  public readonly name = 'CategoryAndAreaRule';

  public evaluate(draft: FeedbackDraft, _context: ModerationContext): ModerationRuleTrace {
    if (draft.category === FeedbackCategory.UNSELECTED) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.CATEGORY_UNSELECTED,
        confidenceScore: 1.0,
        message: 'Escolha o tipo de relato (Bug, Melhoria ou Ideia de UX) antes de enviar.',
        details: { category: draft.category, appArea: draft.appArea },
      };
    }

    return {
      ruleName: this.name,
      decision: ModerationRuleDecision.PASSED,
      rejectionReason: ModerationRejectionReason.NONE,
      confidenceScore: 1.0,
      message: 'Categoria válida informada.',
      details: { category: draft.category, appArea: draft.appArea },
    };
  }
}
