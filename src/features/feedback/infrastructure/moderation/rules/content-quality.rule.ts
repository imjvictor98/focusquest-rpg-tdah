import {
  FEEDBACK_DESCRIPTION_MIN_LENGTH,
  FEEDBACK_MIN_MEANINGFUL_WORDS,
  FEEDBACK_TITLE_MIN_LENGTH,
} from '../../../domain/constants/feedback-rules.constants';
import { ModerationRejectionReason } from '../../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../../domain/enums/moderation-rule-decision.enum';
import { FeedbackDraft } from '../../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../../domain/interfaces/moderation-rule.interface';
import { extractMeaningfulWords, normalizeText } from '../text-normalizer.util';

const KEYBOARD_SMASH_TOKENS = [
  'asdf',
  'qwer',
  'zxcv',
  'hjkl',
  'uiop',
  'jklc',
  'wasd',
  'lkjh',
  'poiu',
  'mnbv',
  'qwerty',
  'abcdef',
  '123456',
  'blablabla',
  'huehue',
  'kkkk',
  'rsrsrs',
];

export class ContentQualityRule implements IModerationRule {
  public readonly name = 'ContentQualityRule';

  public evaluate(draft: FeedbackDraft, _context: ModerationContext): ModerationRuleTrace {
    const title = draft.title.trim();
    const description = draft.description.trim();

    if (
      title.length < FEEDBACK_TITLE_MIN_LENGTH ||
      description.length < FEEDBACK_DESCRIPTION_MIN_LENGTH
    ) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.TOO_SHORT,
        confidenceScore: 0.98,
        message: `Conte um pouco mais de detalhes (título com pelo menos ${FEEDBACK_TITLE_MIN_LENGTH} caracteres e descrição com ${FEEDBACK_DESCRIPTION_MIN_LENGTH}+).`,
        details: {
          titleLength: title.length,
          descriptionLength: description.length,
        },
      };
    }

    const normalizedCombined = normalizeText(`${title} ${description}`);
    const meaningfulWords = extractMeaningfulWords(normalizedCombined);

    if (meaningfulWords.length < FEEDBACK_MIN_MEANINGFUL_WORDS) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.TOO_SHORT,
        confidenceScore: 0.96,
        message: 'Escreva uma frase completa explicando o que aconteceu ou o que você gostaria de melhorar.',
        details: { meaningfulWordCount: meaningfulWords.length },
      };
    }

    const normalizedDescription = normalizeText(description);
    const compactDescription = normalizedDescription.replace(/\s+/g, '');
    const alphaInDescription = (normalizedDescription.match(/[a-z]/g) ?? []).length;
    const alphabeticRatio =
      compactDescription.length > 0 ? alphaInDescription / compactDescription.length : 0;
    const uniqueCharCount = new Set(compactDescription.split('')).size;

    const allLetters = normalizedCombined.replace(/[^a-z]/g, '');
    const vowelCount = (allLetters.match(/[aeiouy]/g) ?? []).length;
    const vowelRatio = allLetters.length > 0 ? vowelCount / allLetters.length : 0;

    const hasRepeatedRun = /(.)\1{4,}/i.test(title) || /(.)\1{4,}/i.test(description);
    const hasKeyboardSmash = KEYBOARD_SMASH_TOKENS.some((token) =>
      normalizedCombined.replace(/\s+/g, '').includes(token)
    );
    const hasLongConsonantCluster = /[bcdfghjklmnpqrstvwxz]{6,}/i.test(normalizedCombined);
    const uniqueWordRatio = new Set(meaningfulWords).size / meaningfulWords.length;
    const hasExcessiveWordRepetition = meaningfulWords.length >= 6 && uniqueWordRatio < 0.35;

    const isGibberish =
      hasRepeatedRun ||
      hasKeyboardSmash ||
      hasLongConsonantCluster ||
      hasExcessiveWordRepetition ||
      alphabeticRatio < 0.45 ||
      uniqueCharCount < 7 ||
      vowelRatio < 0.15 ||
      vowelRatio > 0.78;

    if (isGibberish) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.GIBBERISH,
        confidenceScore: 0.95,
        message: 'O texto parece conter caracteres aleatórios ou repetidos. Descreva o ponto com palavras claras para ajudar o dev.',
        details: {
          hasRepeatedRun,
          hasKeyboardSmash,
          hasLongConsonantCluster,
          hasExcessiveWordRepetition,
          alphabeticRatio: Number(alphabeticRatio.toFixed(3)),
          uniqueCharCount,
          vowelRatio: Number(vowelRatio.toFixed(3)),
        },
      };
    }

    return {
      ruleName: this.name,
      decision: ModerationRuleDecision.PASSED,
      rejectionReason: ModerationRejectionReason.NONE,
      confidenceScore: 0.95,
      message: 'Qualidade textual aprovada.',
      details: {
        meaningfulWordCount: meaningfulWords.length,
        alphabeticRatio: Number(alphabeticRatio.toFixed(3)),
        uniqueCharCount,
      },
    };
  }
}
