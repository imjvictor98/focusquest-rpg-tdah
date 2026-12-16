import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { UNSET_DATE_SENTINEL } from '../../domain/constants/feedback-rules.constants';
import { FeedbackHistoryLoadState } from '../../domain/enums/feedback-history-load-state.enum';
import { ModerationStatus } from '../../domain/enums/moderation-status.enum';
import {
  FEEDBACK_AREA_LABELS,
  FEEDBACK_CATEGORY_UI,
  ISSUE_RESOLUTION_LABELS,
  MODERATION_STATUS_LABELS,
} from '../constants/feedback-ui-labels.constants';
import { FeedbackHistoryListProps } from '../interfaces/feedback-history-list-props.interface';

function formatRelativeDate(iso: string): string {
  if (!iso || iso === UNSET_DATE_SENTINEL) return 'Agora';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Agora';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const FeedbackHistoryList: React.FC<FeedbackHistoryListProps> = ({
  submissions,
  loadState,
  errorMessage,
  onRetry,
  onGoToSubmit,
}) => {
  if (loadState === FeedbackHistoryLoadState.LOADING && submissions.length === 0) {
    return (
      <div className="bg-[#0B0F19]/80 border border-[#1E293B] rounded-2xl p-8 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-violet-400 animate-spin" />
        <p className="text-xs sm:text-sm text-slate-400">
          Buscando seus relatos no Neon PostgreSQL...
        </p>
      </div>
    );
  }

  if (loadState === FeedbackHistoryLoadState.ERROR && submissions.length === 0) {
    return (
      <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-6 text-center space-y-3">
        <AlertCircle className="w-7 h-7 text-rose-400 mx-auto" />
        <p className="text-xs sm:text-sm text-rose-200">{errorMessage}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Tentar novamente
        </button>
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="bg-[#0B0F19]/70 border border-dashed border-[#1E293B] rounded-2xl p-7 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-violet-400 mx-auto" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-white">Nenhum relato enviado ainda</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Encontrou algum problema ou teve uma ideia para melhorar o FocusQuest? Envie seu
            primeiro relato e ganhe XP na hora!
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSubmit}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-violet-600/20"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Enviar primeiro relato
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
      {submissions.map((item) => {
        const categoryMeta = FEEDBACK_CATEGORY_UI[item.category];
        const isApproved = item.moderationStatus === ModerationStatus.APPROVED;

        return (
          <article
            key={item.id}
            className="bg-[#0B0F19] border border-[#1E293B] hover:border-slate-700 rounded-2xl p-4 space-y-2.5 transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${categoryMeta.accentClass}`}
                >
                  {categoryMeta.label}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {FEEDBACK_AREA_LABELS[item.appArea]}
                </span>
              </div>

              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatRelativeDate(item.createdAt)}
              </span>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white">{item.title}</h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed break-words">
                {item.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1E293B]/80">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    isApproved
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {isApproved ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {MODERATION_STATUS_LABELS[item.moderationStatus]}
                </span>

                {isApproved && (
                  <span className="text-[11px] font-semibold text-slate-400">
                    • {ISSUE_RESOLUTION_LABELS[item.issueResolutionStatus]}
                  </span>
                )}
              </div>

              {item.xpAwarded > 0 && (
                <span className="text-xs font-mono font-bold text-emerald-400">
                  +{item.xpAwarded} XP · +{item.coinsAwarded} 🪙
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
