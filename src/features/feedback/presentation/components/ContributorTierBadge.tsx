import React from 'react';
import { Award, Coins, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { CONTRIBUTOR_TIER_DEFINITIONS } from '../../domain/constants/feedback-rules.constants';
import { ContributorTier } from '../../domain/enums/contributor-tier.enum';
import { CONTRIBUTOR_TIER_UI } from '../constants/feedback-ui-labels.constants';
import { ContributorTierBadgeProps } from '../interfaces/contributor-tier-badge-props.interface';

function computeBracketProgressPercent(
  approvedCount: number,
  currentTier: ContributorTier,
  nextTier: ContributorTier
): number {
  if (currentTier === ContributorTier.COMMUNITY_LEGEND) {
    return 100;
  }

  const currentDef = CONTRIBUTOR_TIER_DEFINITIONS.find((def) => def.tier === currentTier);
  const nextDef = CONTRIBUTOR_TIER_DEFINITIONS.find((def) => def.tier === nextTier);

  const floor = currentDef ? currentDef.minApprovedCount : 0;
  const ceiling = nextDef ? nextDef.minApprovedCount : floor + 1;
  const span = Math.max(1, ceiling - floor);
  const ratio = ((approvedCount - floor) / span) * 100;
  return Math.max(approvedCount > 0 ? 10 : 0, Math.min(100, Math.round(ratio)));
}

export const ContributorTierBadge: React.FC<ContributorTierBadgeProps> = ({ progress }) => {
  const tierUi = CONTRIBUTOR_TIER_UI[progress.contributorTier];
  const nextTierUi = CONTRIBUTOR_TIER_UI[progress.nextTier];
  const todayUtc = new Date().toISOString().slice(0, 10);
  const usedToday =
    progress.dailyWindowDate === todayUtc ? progress.dailyRewardedCount : 0;
  const progressPercent = computeBracketProgressPercent(
    progress.approvedCount,
    progress.contributorTier,
    progress.nextTier
  );

  return (
    <div className="bg-[#0B0F19]/90 border border-[#1E293B] rounded-2xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/25 to-emerald-500/25 border border-violet-400/40 flex items-center justify-center shrink-0">
            <Award className={`w-5 h-5 ${tierUi.accentTextClass}`} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${tierUi.badgeClass}`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {tierUi.label}
              </span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30">
                {tierUi.multiplierLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{tierUi.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <div className="px-2.5 py-1.5 rounded-xl bg-[#131A2A] border border-[#1E293B] flex items-center gap-1.5 text-xs font-mono">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-bold text-white">{progress.totalFeedbackXp}</span>
            <span className="text-slate-400">XP</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#131A2A] border border-[#1E293B] flex items-center gap-1.5 text-xs font-mono">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold text-amber-300">{progress.totalFeedbackCoins}</span>
          </div>
          <div
            className="px-2.5 py-1.5 rounded-xl bg-[#131A2A] border border-[#1E293B] flex items-center gap-1.5 text-xs font-mono"
            title="Limite diário de relatos premiados para manter qualidade"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-slate-300">
              {usedToday}/{progress.dailyRewardCap} hoje
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-slate-400">
            {progress.approvedCount}{' '}
            {progress.approvedCount === 1 ? 'relato validado' : 'relatos validados'}
          </span>
          {progress.contributorTier === ContributorTier.COMMUNITY_LEGEND ? (
            <span className="text-amber-300">Tier Máximo Alcançado!</span>
          ) : (
            <span className="text-violet-300">
              Faltam {progress.approvedNeededForNextTier} para{' '}
              <strong>{nextTierUi.label}</strong> ({nextTierUi.multiplierLabel})
            </span>
          )}
        </div>
        <div className="w-full h-2.5 bg-[#131A2A] rounded-full overflow-hidden border border-[#1E293B] p-0.5">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${tierUi.barGradientClass} transition-all duration-500 ease-out`}
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
