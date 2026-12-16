import React from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  Coins,
  HeartHandshake,
  History,
  PlusCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { RewardGrantStatus } from '../../domain/enums/reward-grant-status.enum';
import { CONTRIBUTOR_TIER_UI } from '../constants/feedback-ui-labels.constants';
import { FeedbackCelebrationCardProps } from '../interfaces/feedback-celebration-card-props.interface';

export const FeedbackCelebrationCard: React.FC<FeedbackCelebrationCardProps> = ({
  result,
  onSendAnother,
  onCloseModal,
  onViewHistory,
}) => {
  const { reward, submission } = result;
  const tierMeta = CONTRIBUTOR_TIER_UI[reward.currentTier];
  const isDailyCapReached = reward.grantStatus === RewardGrantStatus.DAILY_CAP_REACHED;

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-400/50 bg-gradient-to-br from-[#0B0F19] via-[#131A2A] to-[#171B34] p-6 sm:p-7 text-center shadow-[0_0_50px_rgba(16,185,129,0.18)] animate-celebration-pop space-y-5">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-25">
        <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent animate-shimmer-sweep" />
      </div>

      <div className="relative mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500/25 to-violet-500/30 border border-emerald-400/50 flex items-center justify-center shadow-lg shadow-emerald-500/20">
        <HeartHandshake className="w-10 h-10 text-emerald-300 animate-bounce" />
      </div>

      <div className="space-y-2 relative">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Apoio ao Dev Registrado!
        </span>

        <h3 className="text-xl sm:text-2xl font-black text-white">
          Obrigado por fortalecer o FocusQuest!
        </h3>

        <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
          Seu relato <strong className="text-white">“{submission.title}”</strong> passou na
          verificação e já está salvo na fila do desenvolvedor.
        </p>
      </div>

      {isDailyCapReached ? (
        <div className="relative bg-sky-500/10 border border-sky-500/30 rounded-2xl p-4 text-xs sm:text-sm text-sky-200 leading-relaxed">
          <p className="font-bold text-sky-300 mb-1 flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Relato salvo com carinho!
          </p>
          Você já atingiu o limite diário de {result.progress.dailyRewardCap} recompensas de XP por
          hoje, mas sua contribuição continua subindo seu progresso de Tier e ajudando o projeto!
        </div>
      ) : (
        <div className="relative flex flex-wrap items-center justify-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            <div className="text-left">
              <span className="block text-[10px] uppercase tracking-wider font-bold text-emerald-300/80">
                Experiência
              </span>
              <span className="text-lg font-black font-mono text-emerald-300">
                +{reward.xpAwarded} XP
              </span>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <div className="text-left">
              <span className="block text-[10px] uppercase tracking-wider font-bold text-amber-300/80">
                Moedas
              </span>
              <span className="text-lg font-black font-mono text-amber-300">
                +{reward.coinsAwarded} 🪙
              </span>
            </div>
          </div>
        </div>
      )}

      {reward.tierUp && (
        <div className="relative bg-violet-500/15 border border-violet-400/50 rounded-2xl p-3.5 flex items-center justify-center gap-2.5 text-xs sm:text-sm text-violet-100">
          <ArrowUpCircle className="w-5 h-5 text-violet-300 shrink-0" />
          <span>
            <strong>Tier Up!</strong> Você agora é{' '}
            <strong className={tierMeta.accentTextClass}>{tierMeta.label}</strong> (
            {tierMeta.multiplierLabel} nos próximos envios)!
          </span>
        </div>
      )}

      <div className="relative flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onSendAnother}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] hover:from-[#7C3AED] hover:to-[#4F46E5] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-violet-600/25 transition-all active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          Enviar outro relato
        </button>

        <button
          type="button"
          onClick={onViewHistory}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#0B0F19] hover:bg-[#1A2337] border border-[#1E293B] text-slate-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <History className="w-4 h-4 text-violet-400" />
          Ver meus envios
        </button>

        <button
          type="button"
          onClick={onCloseModal}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-transparent hover:bg-slate-800/60 text-slate-400 hover:text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          Voltar às missões
        </button>
      </div>
    </div>
  );
};
