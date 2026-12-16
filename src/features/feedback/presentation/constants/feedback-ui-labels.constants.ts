import { ContributorTier } from '../../domain/enums/contributor-tier.enum';
import { FeedbackArea } from '../../domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../../domain/enums/feedback-category.enum';
import { IssueResolutionStatus } from '../../domain/enums/issue-resolution-status.enum';
import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ModerationStatus } from '../../domain/enums/moderation-status.enum';
import { ContributorTierUiMeta } from '../interfaces/contributor-tier-ui-meta.interface';
import { FeedbackCategoryUiMeta } from '../interfaces/feedback-category-ui-meta.interface';
import { RejectionGuidanceUiMeta } from '../interfaces/rejection-guidance-ui-meta.interface';

export const SELECTABLE_FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  FeedbackCategory.BUG_REPORT,
  FeedbackCategory.IMPROVEMENT,
  FeedbackCategory.UX_IDEA,
];

export const SELECTABLE_FEEDBACK_AREAS: readonly FeedbackArea[] = [
  FeedbackArea.QUEST_BOARD,
  FeedbackArea.BOSS_BATTLE,
  FeedbackArea.TUNNEL_MODE,
  FeedbackArea.BRAIN_DUMP,
  FeedbackArea.REWARD_SHOP,
  FeedbackArea.ONBOARDING,
  FeedbackArea.GENERAL,
];

export const FEEDBACK_CATEGORY_UI: Record<FeedbackCategory, FeedbackCategoryUiMeta> = {
  [FeedbackCategory.UNSELECTED]: {
    label: 'Selecione o tipo',
    shortDescription: 'Escolha entre Bug, Melhoria ou Ideia',
    placeholderTitle: 'Resumo curto do que você observou',
    placeholderDescription: 'Explique o contexto e como o app se comportou...',
    accentClass: 'border-[#1E293B] text-slate-400',
  },
  [FeedbackCategory.BUG_REPORT]: {
    label: 'Reportar Bug / Erro',
    shortDescription: 'Algo quebrou, travou ou não deu certo',
    placeholderTitle: 'Ex: Botão de atacar Boss não reduziu HP',
    placeholderDescription:
      'Ex: Cliquei em atacar na subtarefa do Boss e o HP continuou igual na tela de missões...',
    accentClass: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
  },
  [FeedbackCategory.IMPROVEMENT]: {
    label: 'Sugerir Melhoria',
    shortDescription: 'Deixar uma função atual ainda mais útil',
    placeholderTitle: 'Ex: Atalho de teclado no Modo Túnel',
    placeholderDescription:
      'Ex: Seria ótimo poder pausar o cronômetro do Modo Túnel com a barra de espaço...',
    accentClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
  },
  [FeedbackCategory.UX_IDEA]: {
    label: 'Ideia de UX / Foco',
    shortDescription: 'Nova mecânica para ajudar sua mente TDAH',
    placeholderTitle: 'Ex: Som suave ao concluir Brain Dump',
    placeholderDescription:
      'Ex: Quando eu converter um item do Brain Dump em missão, poderia tocar um efeito visual...',
    accentClass: 'border-violet-500/40 bg-violet-500/10 text-violet-200',
  },
};

export const FEEDBACK_AREA_LABELS: Record<FeedbackArea, string> = {
  [FeedbackArea.UNSPECIFIED]: 'Não especificado',
  [FeedbackArea.QUEST_BOARD]: 'Quadro de Missões',
  [FeedbackArea.BOSS_BATTLE]: 'Batalha de Boss',
  [FeedbackArea.TUNNEL_MODE]: 'Modo Túnel',
  [FeedbackArea.BRAIN_DUMP]: 'Brain Dump',
  [FeedbackArea.REWARD_SHOP]: 'Loja de Recompensas',
  [FeedbackArea.ONBOARDING]: 'Tutorial / Passkey',
  [FeedbackArea.GENERAL]: 'Geral / Navegação',
};

export const CONTRIBUTOR_TIER_UI: Record<ContributorTier, ContributorTierUiMeta> = {
  [ContributorTier.NONE]: {
    label: 'Novo Apoiador',
    subtitle: 'Envie seu 1º relato válido para desbloquear seu título',
    multiplierLabel: '1.0x XP',
    badgeClass: 'bg-slate-800/80 border-slate-700 text-slate-300',
    accentTextClass: 'text-slate-300',
    barGradientClass: 'from-slate-500 to-violet-500',
  },
  [ContributorTier.SCOUT]: {
    label: 'Explorador de Bugs',
    subtitle: 'Primeiro relato aprovado na guilda',
    multiplierLabel: '1.0x XP',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
    accentTextClass: 'text-emerald-300',
    barGradientClass: 'from-emerald-500 to-teal-400',
  },
  [ContributorTier.BUG_HUNTER]: {
    label: 'Caçador de Issues',
    subtitle: 'Bônus ativo em toda nova contribuição',
    multiplierLabel: '1.2x XP',
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
    accentTextClass: 'text-sky-300',
    barGradientClass: 'from-sky-500 to-indigo-400',
  },
  [ContributorTier.CODE_GUARDIAN]: {
    label: 'Guardião do Código',
    subtitle: 'Apoiador de elite com bônus turbinado',
    multiplierLabel: '1.4x XP',
    badgeClass: 'bg-violet-500/20 border-violet-400/50 text-violet-200',
    accentTextClass: 'text-violet-300',
    barGradientClass: 'from-violet-500 to-fuchsia-400',
  },
  [ContributorTier.COMMUNITY_LEGEND]: {
    label: 'Lenda da Comunidade',
    subtitle: 'Tier máximo de apoio ao FocusQuest RPG',
    multiplierLabel: '1.6x XP',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    accentTextClass: 'text-amber-300',
    barGradientClass: 'from-amber-400 via-orange-400 to-rose-400',
  },
};

export const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  [ModerationStatus.PENDING]: 'Em análise',
  [ModerationStatus.APPROVED]: 'Validado',
  [ModerationStatus.REJECTED]: 'Ajuste necessário',
};

export const ISSUE_RESOLUTION_LABELS: Record<IssueResolutionStatus, string> = {
  [IssueResolutionStatus.OPEN]: 'Na fila do dev',
  [IssueResolutionStatus.ACKNOWLEDGED]: 'Lido pelo dev',
  [IssueResolutionStatus.IN_PROGRESS]: 'Em desenvolvimento',
  [IssueResolutionStatus.RESOLVED]: 'Resolvido',
  [IssueResolutionStatus.WONT_FIX]: 'Arquivado',
};

export const REJECTION_GUIDANCE_UI: Record<ModerationRejectionReason, RejectionGuidanceUiMeta> = {
  [ModerationRejectionReason.NONE]: {
    headline: 'Tudo certo',
    tip: '',
  },
  [ModerationRejectionReason.CATEGORY_UNSELECTED]: {
    headline: 'Faltou escolher o tipo de relato',
    tip: 'Selecione se você está reportando um Bug, sugerindo uma Melhoria ou enviando uma Ideia de UX.',
  },
  [ModerationRejectionReason.TOO_SHORT]: {
    headline: 'Quase lá! Adicione só mais um pouco de contexto',
    tip: 'Inclua o que você clicou ou o que esperava que acontecesse (título 6+ letras, descrição 20+ letras e 5+ palavras).',
  },
  [ModerationRejectionReason.GIBBERISH]: {
    headline: 'Texto com letras repetidas ou aleatórias',
    tip: 'Sem pressa! Descreva o ponto com suas palavras para o desenvolvedor conseguir reproduzir ou entender a ideia.',
  },
  [ModerationRejectionReason.PROFANITY]: {
    headline: 'Vamos manter o ambiente leve e respeitoso',
    tip: 'Remova palavrões ou links externos para enviar seu feedback com segurança.',
  },
  [ModerationRejectionReason.OFF_TOPIC]: {
    headline: 'Esse relato parece fora do contexto do FocusQuest',
    tip: 'Mencione qual parte do site/app você estava usando (ex.: missões, boss, modo túnel, brain dump, loja ou botão específico).',
  },
  [ModerationRejectionReason.DUPLICATE]: {
    headline: 'Esse relato já foi registrado recentemente',
    tip: 'Você já mandou algo igual ou muito parecido. Se encontrou um novo detalhe, descreva o que mudou.',
  },
  [ModerationRejectionReason.RATE_LIMITED]: {
    headline: 'Respira um pouquinho antes do próximo envio',
    tip: 'Temos uma pausa curta de 45s entre envios para evitar registros repetidos sem querer.',
  },
};
