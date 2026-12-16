import { FEEDBACK_RELEVANCE_PASS_THRESHOLD } from '../../../domain/constants/feedback-rules.constants';
import { FeedbackArea } from '../../../domain/enums/feedback-area.enum';
import { ModerationRejectionReason } from '../../../domain/enums/moderation-rejection-reason.enum';
import { ModerationRuleDecision } from '../../../domain/enums/moderation-rule-decision.enum';
import { FeedbackDraft } from '../../../domain/interfaces/feedback-draft.interface';
import { ModerationContext } from '../../../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../../../domain/interfaces/moderation-rule-trace.interface';
import { IModerationRule } from '../../../domain/interfaces/moderation-rule.interface';
import { escapeRegex, normalizeText } from '../text-normalizer.util';

const FOCUSQUEST_DOMAIN_TERMS: readonly string[] = [
  'focusquest',
  'missao',
  'missoes',
  'quest',
  'quests',
  'boss',
  'bosses',
  'chefao',
  'chefe',
  'hp',
  'subtarefa',
  'subtarefas',
  'subtask',
  'subtasks',
  'micro-passo',
  'micropasso',
  'micropassos',
  'passo',
  'passos',
  'xp',
  'nivel',
  'niveis',
  'level',
  'moeda',
  'moedas',
  'tesouro',
  'combo',
  'on fire',
  'multiplicador',
  'tunel',
  'modo tunel',
  'hiperfoco',
  'cronometro',
  'pomodoro',
  'sprint',
  'timer',
  'brain dump',
  'despejo',
  'loja',
  'recompensa',
  'recompensas',
  'resgatar',
  'tutorial',
  'onboarding',
  'passkey',
  'passkeys',
  'biometria',
  'login',
  'cadastro',
  'conta',
  'senha',
  'nuvem',
  'backup',
  'json',
  'som',
  'audio',
  'mutar',
  'confete',
  'tdah',
  'foco',
  'dopamina',
  'perfil',
  'feedback',
  'tier',
  'barra',
];

const SOFTWARE_FEEDBACK_TERMS: readonly string[] = [
  'app',
  'aplicativo',
  'site',
  'sistema',
  'pagina',
  'tela',
  'botao',
  'botoes',
  'clicar',
  'cliquei',
  'clique',
  'menu',
  'modal',
  'card',
  'aba',
  'filtro',
  'campo',
  'formulario',
  'icone',
  'cor',
  'cores',
  'tema',
  'fonte',
  'layout',
  'mobile',
  'celular',
  'desktop',
  'navegador',
  'carregar',
  'carregando',
  'salvar',
  'salva',
  'salvando',
  'sincronizar',
  'sincronizacao',
  'abrir',
  'abri',
  'fechar',
  'fechei',
  'voltar',
  'bug',
  'erro',
  'falha',
  'falhou',
  'quebrou',
  'travou',
  'trava',
  'travando',
  'lento',
  'lentidao',
  'nao funcionou',
  'nao funciona',
  'nao deu certo',
  'nao consigo',
  'nao aparece',
  'sumiu',
  'problema',
  'issue',
  'melhoria',
  'melhorar',
  'sugestao',
  'sugiro',
  'poderia',
  'adicionar',
  'falta',
  'seria legal',
  'funcionalidade',
  'feature',
  'usabilidade',
  'interface',
  'notificacao',
  'animacao',
  'efeito',
  'ataque',
  'atacar',
  'concluir',
  'deletar',
  'excluir',
  'editar',
  'criar',
  'desenvolvedor',
  'dev',
];

const OFF_TOPIC_TERMS: readonly string[] = [
  'receita de bolo',
  'futebol',
  'flamengo',
  'corinthians',
  'palmeiras',
  'politica',
  'eleicao',
  'presidente',
  'novela',
  'bbb',
  'fofoca',
  'horoscopo',
  'signo',
  'piada',
  'previsao do tempo',
  'cotacao do dolar',
  'bitcoin',
  'cripto',
];

function containsTerm(normalizedText: string, term: string): boolean {
  const escaped = escapeRegex(term).replace(/\s+/g, '\\s+');
  const pattern = new RegExp(`\\b${escaped}\\b`, 'i');
  return pattern.test(normalizedText);
}

export class AppRelevanceRule implements IModerationRule {
  public readonly name = 'AppRelevanceRule';

  public evaluate(draft: FeedbackDraft, _context: ModerationContext): ModerationRuleTrace {
    const normalized = normalizeText(`${draft.title} ${draft.description}`);

    let domainMatches = 0;
    for (const term of FOCUSQUEST_DOMAIN_TERMS) {
      if (containsTerm(normalized, term)) {
        domainMatches += 1;
      }
    }

    let softwareMatches = 0;
    for (const term of SOFTWARE_FEEDBACK_TERMS) {
      if (containsTerm(normalized, term)) {
        softwareMatches += 1;
      }
    }

    let offTopicMatches = 0;
    for (const term of OFF_TOPIC_TERMS) {
      if (containsTerm(normalized, term)) {
        offTopicMatches += 1;
      }
    }

    const areaBonus = draft.appArea !== FeedbackArea.UNSPECIFIED ? 0.1 : 0;
    const rawScore =
      domainMatches * 0.35 + softwareMatches * 0.2 + areaBonus - offTopicMatches * 0.45;
    const clampedScore = Number(Math.max(0, Math.min(1, rawScore)).toFixed(3));

    if (clampedScore < FEEDBACK_RELEVANCE_PASS_THRESHOLD) {
      return {
        ruleName: this.name,
        decision: ModerationRuleDecision.REJECTED,
        rejectionReason: ModerationRejectionReason.OFF_TOPIC,
        confidenceScore: Number((1 - clampedScore).toFixed(3)),
        message: 'Esse relato não parece ligado ao FocusQuest RPG. Cite qual tela, botão, missão ou recurso do app você usou.',
        details: {
          domainMatches,
          softwareMatches,
          offTopicMatches,
          relevanceScore: clampedScore,
        },
      };
    }

    return {
      ruleName: this.name,
      decision: ModerationRuleDecision.PASSED,
      rejectionReason: ModerationRejectionReason.NONE,
      confidenceScore: Number(Math.max(0.55, clampedScore).toFixed(3)),
      message: 'Relato relevante para o FocusQuest RPG.',
      details: {
        domainMatches,
        softwareMatches,
        offTopicMatches,
        relevanceScore: clampedScore,
      },
    };
  }
}
