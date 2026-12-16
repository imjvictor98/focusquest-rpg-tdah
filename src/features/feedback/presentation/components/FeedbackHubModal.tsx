import React, { useEffect } from 'react';
import {
  Bug,
  Coins,
  HeartHandshake,
  History,
  Lightbulb,
  MessageSquareHeart,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  FEEDBACK_DESCRIPTION_MAX_LENGTH,
  FEEDBACK_DESCRIPTION_MIN_LENGTH,
  FEEDBACK_TITLE_MAX_LENGTH,
  FEEDBACK_TITLE_MIN_LENGTH,
} from '../../domain/constants/feedback-rules.constants';
import { FeedbackAnimationState } from '../../domain/enums/feedback-animation-state.enum';
import { FeedbackCategory } from '../../domain/enums/feedback-category.enum';
import { FeedbackModalTab } from '../../domain/enums/feedback-modal-tab.enum';
import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { SubmissionState } from '../../domain/enums/submission-state.enum';
import {
  feedbackClientGateway,
  feedbackRewardCalculator,
} from '../../infrastructure/container/feedback-client.container';
import {
  FEEDBACK_AREA_LABELS,
  FEEDBACK_CATEGORY_UI,
  REJECTION_GUIDANCE_UI,
  SELECTABLE_FEEDBACK_AREAS,
  SELECTABLE_FEEDBACK_CATEGORIES,
} from '../constants/feedback-ui-labels.constants';
import { useFeedbackSystem } from '../hooks/use-feedback-system';
import { FeedbackHubModalProps } from '../interfaces/feedback-hub-modal-props.interface';
import { ContributorTierBadge } from './ContributorTierBadge';
import { FeedbackCelebrationCard } from './FeedbackCelebrationCard';
import { FeedbackHistoryList } from './FeedbackHistoryList';

function renderCategoryIcon(category: FeedbackCategory) {
  if (category === FeedbackCategory.BUG_REPORT) {
    return <Bug className="w-4 h-4 text-rose-400" />;
  }
  if (category === FeedbackCategory.IMPROVEMENT) {
    return <Wrench className="w-4 h-4 text-amber-400" />;
  }
  return <Lightbulb className="w-4 h-4 text-violet-400" />;
}

export const FeedbackHubModal: React.FC<FeedbackHubModalProps> = ({
  isOpen,
  onClose,
  onBeforeSubmit,
  onFeedbackApproved,
  onFeedbackRejected,
  onProgressLoaded,
}) => {
  const {
    draft,
    activeTab,
    submissionState,
    animationState,
    historyLoadState,
    progress,
    submissions,
    lastSubmissionResult,
    feedbackErrorMessage,
    historyErrorMessage,
    setCategory,
    setAppArea,
    setTitle,
    setDescription,
    setActiveTab,
    submitDraft,
    resetForNewSubmission,
    reloadOverview,
  } = useFeedbackSystem({
    isOpen,
    clientGateway: feedbackClientGateway,
    onBeforeSubmit,
    onFeedbackApproved,
    onFeedbackRejected,
    onProgressLoaded,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const activeCategoryUi = FEEDBACK_CATEGORY_UI[draft.category];
  const rewardPreview = feedbackRewardCalculator.previewReward(
    draft.category,
    progress.approvedCount
  );

  const isScanning = animationState === FeedbackAnimationState.SCANNING;
  const isCelebrating =
    animationState === FeedbackAnimationState.CELEBRATING &&
    submissionState === SubmissionState.APPROVED;
  const isNeedsAdjustment = animationState === FeedbackAnimationState.NEEDS_ADJUSTMENT;

  const rejectionReason = lastSubmissionResult.moderation.rejectionReason;
  const rejectionGuidance = REJECTION_GUIDANCE_UI[rejectionReason];

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitDraft();
  };

  const titleLength = draft.title.trim().length;
  const descriptionLength = draft.description.trim().length;

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-hub-title"
    >
      <div className="bg-[#131A2A] border border-[#1E293B] rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-5 my-auto relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-violet-500/25 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2
                id="feedback-hub-title"
                className="text-lg sm:text-xl font-black text-white flex items-center gap-2"
              >
                Central de Feedback & Issues
              </h2>
              <p className="text-xs text-slate-400">
                Reporte bugs, sugira melhorias, apoie o desenvolvedor e ganhe XP extra!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#0B0F19] border border-[#1E293B] text-slate-400 hover:text-white transition-colors"
            aria-label="Fechar Central de Feedback"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contributor Tier & Progress Header */}
        <ContributorTierBadge progress={progress} />

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-[#0B0F19] p-1.5 rounded-2xl border border-[#1E293B]">
          <button
            type="button"
            onClick={() => setActiveTab(FeedbackModalTab.SUBMIT)}
            className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === FeedbackModalTab.SUBMIT
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Enviar Relato</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(FeedbackModalTab.HISTORY)}
            className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === FeedbackModalTab.HISTORY
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Meus Envios ({submissions.length})</span>
          </button>
        </div>

        {/* Content Area */}
        {activeTab === FeedbackModalTab.HISTORY ? (
          <FeedbackHistoryList
            submissions={submissions}
            loadState={historyLoadState}
            errorMessage={historyErrorMessage}
            onRetry={() => void reloadOverview()}
            onGoToSubmit={() => setActiveTab(FeedbackModalTab.SUBMIT)}
          />
        ) : isCelebrating ? (
          <FeedbackCelebrationCard
            result={lastSubmissionResult}
            onSendAnother={resetForNewSubmission}
            onCloseModal={onClose}
            onViewHistory={() => setActiveTab(FeedbackModalTab.HISTORY)}
          />
        ) : (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            {/* Scanning Shield Overlay */}
            {isScanning && (
              <div className="bg-violet-500/15 border border-violet-400/50 rounded-2xl p-4 flex items-center gap-3 animate-shield-scan">
                <div className="p-2.5 rounded-xl bg-violet-500/20 text-violet-300 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-white">
                    Escudo de Qualidade verificando seu relato...
                  </p>
                  <p className="text-xs text-violet-200/80">
                    Validando contexto no FocusQuest e preparando sua recompensa de XP.
                  </p>
                </div>
              </div>
            )}

            {/* Gentle Non-Punitive Adjustment Notice */}
            {isNeedsAdjustment && (
              <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-4 space-y-1.5 animate-gentle-nudge">
                <p className="text-xs sm:text-sm font-extrabold text-amber-300">
                  {submissionState === SubmissionState.ERROR
                    ? 'Ops, falha temporária no envio'
                    : rejectionReason !== ModerationRejectionReason.NONE
                    ? rejectionGuidance.headline
                    : 'Ajuste necessário antes de enviar'}
                </p>
                <p className="text-xs text-amber-100/90 leading-relaxed">
                  {submissionState === SubmissionState.ERROR
                    ? feedbackErrorMessage
                    : lastSubmissionResult.moderation.userMessage || rejectionGuidance.tip}
                </p>
                {submissionState === SubmissionState.REJECTED && rejectionGuidance.tip && (
                  <p className="text-[11px] text-amber-200/75 pt-0.5">
                    Dica: {rejectionGuidance.tip}
                  </p>
                )}
              </div>
            )}

            {/* 1. Category Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  1. O que você quer compartilhar?
                </label>
                {draft.category !== FeedbackCategory.UNSELECTED && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-300">
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />+{rewardPreview.xp} XP ·{' '}
                    <Coins className="w-3.5 h-3.5 text-amber-400" />+{rewardPreview.coins} 🪙
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SELECTABLE_FEEDBACK_CATEGORIES.map((category) => {
                  const meta = FEEDBACK_CATEGORY_UI[category];
                  const preview = feedbackRewardCalculator.previewReward(
                    category,
                    progress.approvedCount
                  );
                  const selected = draft.category === category;

                  return (
                    <button
                      key={category}
                      type="button"
                      disabled={isScanning}
                      onClick={() => setCategory(category)}
                      className={`text-left p-3 rounded-2xl border transition-all ${
                        selected
                          ? 'bg-violet-500/15 border-violet-400 shadow-md shadow-violet-500/15'
                          : 'bg-[#0B0F19] border-[#1E293B] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        {renderCategoryIcon(category)}
                        <span className="text-[10px] font-mono font-bold text-emerald-300">
                          +{preview.xp} XP
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-white">{meta.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {meta.shortDescription}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. App Area Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                2. Em qual parte do FocusQuest?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SELECTABLE_FEEDBACK_AREAS.map((area) => {
                  const selected = draft.appArea === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      disabled={isScanning}
                      onClick={() => setAppArea(area)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        selected
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#0B0F19] border-[#1E293B] text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      {FEEDBACK_AREA_LABELS[area]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Title & Description */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="feedback-title-input"
                    className="font-bold uppercase tracking-wider text-slate-300"
                  >
                    3. Título curto
                  </label>
                  <span
                    className={`font-mono text-[11px] ${
                      titleLength >= FEEDBACK_TITLE_MIN_LENGTH
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {titleLength}/{FEEDBACK_TITLE_MAX_LENGTH} (mín. {FEEDBACK_TITLE_MIN_LENGTH})
                  </span>
                </div>
                <input
                  id="feedback-title-input"
                  type="text"
                  disabled={isScanning}
                  maxLength={FEEDBACK_TITLE_MAX_LENGTH}
                  value={draft.title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={activeCategoryUi.placeholderTitle}
                  className="w-full bg-[#0B0F19] border border-[#1E293B] focus:border-violet-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="feedback-description-input"
                    className="font-bold uppercase tracking-wider text-slate-300"
                  >
                    4. O que aconteceu ou o que podemos melhorar?
                  </label>
                  <span
                    className={`font-mono text-[11px] ${
                      descriptionLength >= FEEDBACK_DESCRIPTION_MIN_LENGTH
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {descriptionLength}/{FEEDBACK_DESCRIPTION_MAX_LENGTH} (mín.{' '}
                    {FEEDBACK_DESCRIPTION_MIN_LENGTH})
                  </span>
                </div>
                <textarea
                  id="feedback-description-input"
                  rows={4}
                  disabled={isScanning}
                  maxLength={FEEDBACK_DESCRIPTION_MAX_LENGTH}
                  value={draft.description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={activeCategoryUi.placeholderDescription}
                  className="w-full bg-[#0B0F19] border border-[#1E293B] focus:border-violet-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none transition-colors resize-y"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                Relatos claros sobre o FocusQuest ganham XP e sobem seu Tier!
              </p>

              <button
                type="submit"
                disabled={isScanning}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-95 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>{isScanning ? 'Validando...' : 'Enviar e Apoiar Dev'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
