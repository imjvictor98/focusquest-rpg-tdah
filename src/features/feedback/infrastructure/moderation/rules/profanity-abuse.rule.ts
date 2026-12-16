import { ModerationRejectionReason } from '../../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../../domain/enums/moderation-rule-decision.enum';
import { FeedbackDraft } from '../../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../../domain/interfaces/moderation-rule.interface';
import {
  collapseRepeatedChars,
  deLeetSpeak,
  normalizeText,
} from '../text-normalizer.util';

const PROFANITY_PATTERNS: readonly RegExp[] = [
  /\bporra+\b/i,
  /\bcaralho+\b/i,
  /\bmerda+\b/i,
  /\bbosta+\b/i,
  /\bputa+\b/i,
  /\bputaria\b/i,
  /\bfoda(?:-se)?\b/i,
  /\bfoder\b/i,
  /\bfudido\b/i,
  /\bfodase\b/i,
  /\bvai se foder\b/i,
  /\bvai tomar no cu\b/i,
  /\bvtnc\b/i,
  /\bvsf\b/i,
  /\bpqp\b/i,
  /\bfilho da puta\b/i,
  /\bfdp\b/i,
  /\bbabaca\b/i,
  /\botario\b/i,
  /\barrombado\b/i,
  /\bdesgraca\b/i,
  /\bvagabundo\b/i,
  /\bcuz[ao]+o?\b/i,
  /\bpiroca\b/i,
  /\bbuceta\b/i,
  /\bxoxota\b/i,
  /\bviado\b/i,
  /\bretardado\b/i,
  /\bimbecil\b/i,
  /\blixo humano\b/i,
  /\bapp lixo\b/i,
  /\bsite lixo\b/i,
  /\bfuck(?:ing|er|ed)?\b/i,
  /\bshit(?:ty)?\b/i,
  /\bbitch\b/i,
  /\basshole\b/i,
  /\bmotherfucker\b/i,
  /\bdickhead\b/i,
  /\bcunt\b/i,
  /\bwhore\b/i,
  /\bslut\b/i,
];

const SPAM_SCAM_PATTERNS: readonly RegExp[] = [
  /https?:\/\//i,
  /\bt\.me\//i,
  /\bbit\.ly\//i,
  /\bwa\.me\//i,
  /\btigrinho\b/i,
  /\bcassino\b/i,
  /\baposta esportiva\b/i,
  /\bganhe dinheiro\b/i,
  /\bpix facil\b/i,
  /\brenda extra\b/i,
  /\bcrypto giveaway\b/i,
];

export class ProfanityAndAbuseRule implements IModerationRule {
  public readonly name = 'ProfanityAndAbuseRule';

  public evaluate(draft: FeedbackDraft, _context: ModerationContext): ModerationRuleTrace {
    const normalized = normalizeText(`${draft.title} ${draft.description}`);
    const deLeeted = deLeetSpeak(normalized);
    const variants = [
      normalized,
      deLeeted,
      collapseRepeatedChars(deLeeted, false),
      collapseRepeatedChars(deLeeted, true),
    ];

    const matchedProfanity = variants.some((variant) =>
      PROFANITY_PATTERNS.some((pattern) => pattern.test(variant))
    );

    const matchedSpam = SPAM_SCAM_PATTERNS.some(
      (pattern) => pattern.test(normalized) || pattern.test(deLeeted)
    );

    if (matchedProfanity || matchedSpam) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.PROFANITY,
        confidenceScore: 0.99,
        message: 'Por favor, mantenha o relato respeitoso, sem ofensas ou links promocionais.',
        details: {
          matchedProfanity,
          matchedSpam,
        },
      };
    }

    return {
      ruleName: this.name,
      decision: ModerationRuleDecision.PASSED,
      rejectionReason: ModerationRejectionReason.NONE,
      confidenceScore: 0.98,
      message: 'Linguagem respeitosa e livre de spam.',
      details: {
        matchedProfanity: false,
        matchedSpam: false,
      },
    };
  }
}
