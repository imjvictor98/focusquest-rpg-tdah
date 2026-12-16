import { useCallback, useEffect, useState } from 'react';
import {
  FEEDBACK_DAILY_REWARD_CAP,
  UNPERSISTED_SUBMISSION_ID,
  UNSET_DATE_SENTINEL,
} from '../../domain/constants/feedback-rules.constants';
import { ContributorTier } from '../../domain/enums/contributor-tier.enum';
import { FeedbackAnimationState } from '../../domain/enums/feedback-animation-state.enum';
import { FeedbackArea } from '../../domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../../domain/enums/feedback-category.enum';
import { FeedbackHistoryLoadState } from '../../domain/enums/feedback-history-load-state.enum';
import { FeedbackModalTab } from '../../domain/enums/feedback-modal-tab.enum';
import { IssueResolutionStatus } from '../../domain/enums/issue-resolution-status.enum';
import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ModerationSource } from '../../domain/enums/moderation-source.enum';
import { ModerationStatus } from '../../domain/enums/moderation-status.enum';
import { RewardGrantStatus } from '../../domain/enums/reward-grant-status.enum';
import { SubmissionState } from '../../domain/enums/submission-state.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { FeedbackDraft } from '../../domain/interfaces/feedback-draft.interface';
import { FeedbackEntry } from '../../domain/interfaces/feedback-entry.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';
import { UseFeedbackSystemOptions } from '../interfaces/use-feedback-system-options.interface';
import { UseFeedbackSystemResult } from '../interfaces/use-feedback-system-result.interface';

const MIN_SCAN_ANIMATION_MS = 450;

function createEmptyDraft(): FeedbackDraft {
  return {
    category: FeedbackCategory.BUG_REPORT,
    appArea: FeedbackArea.QUEST_BOARD,
    title: '',
    description: '',
  };
}

function createEmptyProgress(): ContributorProgress {
  return {
    userId: UNPERSISTED_SUBMISSION_ID,
    approvedCount: 0,
    rejectedCount: 0,
    totalFeedbackXp: 0,
    totalFeedbackCoins: 0,
    contributorTier: ContributorTier.NONE,
    dailyRewardedCount: 0,
    dailyWindowDate: UNSET_DATE_SENTINEL,
    dailyRewardCap: FEEDBACK_DAILY_REWARD_CAP,
    lastSubmissionAt: UNSET_DATE_SENTINEL,
    nextTier: ContributorTier.SCOUT,
    approvedNeededForNextTier: 1,
  };
}

function createEmptySubmissionResult(): SubmitFeedbackResult {
  const emptyProgress = createEmptyProgress();
  return {
    submission: {
      id: UNPERSISTED_SUBMISSION_ID,
      userId: UNPERSISTED_SUBMISSION_ID,
      category: FeedbackCategory.UNSELECTED,
      appArea: FeedbackArea.UNSPECIFIED,
      title: '',
      description: '',
      contentHash: '',
      moderationStatus: ModerationStatus.PENDING,
      rejectionReason: ModerationRejectionReason.NONE,
      moderationScore: 0,
      moderationSource: ModerationSource.HEURISTIC,
      issueResolutionStatus: IssueResolutionStatus.OPEN,
      rewardGrantStatus: RewardGrantStatus.NONE,
      xpAwarded: 0,
      coinsAwarded: 0,
      appliedTier: ContributorTier.NONE,
      createdAt: UNSET_DATE_SENTINEL,
      updatedAt: UNSET_DATE_SENTINEL,
    },
    moderation: {
      status: ModerationStatus.PENDING,
      rejectionReason: ModerationRejectionReason.NONE,
      score: 0,
      source: ModerationSource.HEURISTIC,
      userMessage: '',
      traces: [],
    },
    reward: {
      grantStatus: RewardGrantStatus.NONE,
      xpAwarded: 0,
      coinsAwarded: 0,
      appliedMultiplier: 1.0,
      previousTier: ContributorTier.NONE,
      currentTier: ContributorTier.NONE,
      tierUp: false,
      leveledUp: false,
      newLevel: 0,
    },
    progress: emptyProgress,
  };
}

export function useFeedbackSystem(
  options: UseFeedbackSystemOptions
): UseFeedbackSystemResult {
  const {
    isOpen,
    clientGateway,
    onBeforeSubmit,
    onFeedbackApproved,
    onFeedbackRejected,
    onProgressLoaded,
  } = options;

  const [draft, setDraft] = useState<FeedbackDraft>(() => createEmptyDraft());
  const [activeTab, setActiveTab] = useState<FeedbackModalTab>(FeedbackModalTab.SUBMIT);
  const [submissionState, setSubmissionState] = useState<SubmissionState>(
    SubmissionState.IDLE
  );
  const [animationState, setAnimationState] = useState<FeedbackAnimationState>(
    FeedbackAnimationState.NONE
  );
  const [historyLoadState, setHistoryLoadState] = useState<FeedbackHistoryLoadState>(
    FeedbackHistoryLoadState.IDLE
  );
  const [progress, setProgress] = useState<ContributorProgress>(() =>
    createEmptyProgress()
  );
  const [submissions, setSubmissions] = useState<FeedbackEntry[]>([]);
  const [lastSubmissionResult, setLastSubmissionResult] = useState<SubmitFeedbackResult>(
    () => createEmptySubmissionResult()
  );
  const [feedbackErrorMessage, setFeedbackErrorMessage] = useState<string>('');
  const [historyErrorMessage, setHistoryErrorMessage] = useState<string>('');

  const reloadOverview = useCallback(async () => {
    setHistoryLoadState(FeedbackHistoryLoadState.LOADING);
    setHistoryErrorMessage('');
    try {
      const overview = await clientGateway.getOverview();
      setProgress(overview.progress);
      setSubmissions(overview.submissions);
      setHistoryLoadState(FeedbackHistoryLoadState.READY);
      onProgressLoaded?.(overview.progress);
    } catch (err) {
      setHistoryLoadState(FeedbackHistoryLoadState.ERROR);
      setHistoryErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar seu histórico de feedbacks.'
      );
    }
  }, [clientGateway, onProgressLoaded]);

  useEffect(() => {
    if (!isOpen) {
      setSubmissionState((prev) =>
        prev === SubmissionState.APPROVED ? SubmissionState.IDLE : prev
      );
      setAnimationState((prev) =>
        prev === FeedbackAnimationState.CELEBRATING
          ? FeedbackAnimationState.NONE
          : prev
      );
      setActiveTab(FeedbackModalTab.SUBMIT);
      return;
    }
    void reloadOverview();
  }, [isOpen, reloadOverview]);

  const clearRejectionBannerOnEdit = useCallback(() => {
    setSubmissionState((prev) =>
      prev === SubmissionState.REJECTED || prev === SubmissionState.ERROR
        ? SubmissionState.IDLE
        : prev
    );
    setAnimationState((prev) =>
      prev === FeedbackAnimationState.NEEDS_ADJUSTMENT
        ? FeedbackAnimationState.NONE
        : prev
    );
    setFeedbackErrorMessage('');
  }, []);

  const setCategory = useCallback(
    (category: FeedbackCategory) => {
      clearRejectionBannerOnEdit();
      setDraft((prev) => ({ ...prev, category }));
    },
    [clearRejectionBannerOnEdit]
  );

  const setAppArea = useCallback(
    (appArea: FeedbackArea) => {
      clearRejectionBannerOnEdit();
      setDraft((prev) => ({ ...prev, appArea }));
    },
    [clearRejectionBannerOnEdit]
  );

  const setTitle = useCallback(
    (title: string) => {
      clearRejectionBannerOnEdit();
      setDraft((prev) => ({ ...prev, title }));
    },
    [clearRejectionBannerOnEdit]
  );

  const setDescription = useCallback(
    (description: string) => {
      clearRejectionBannerOnEdit();
      setDraft((prev) => ({ ...prev, description }));
    },
    [clearRejectionBannerOnEdit]
  );

  const resetForNewSubmission = useCallback(() => {
    setSubmissionState(SubmissionState.IDLE);
    setAnimationState(FeedbackAnimationState.NONE);
    setFeedbackErrorMessage('');
    setActiveTab(FeedbackModalTab.SUBMIT);
  }, []);

  const submitDraft = useCallback(async () => {
    if (submissionState === SubmissionState.VALIDATING) {
      return;
    }

    setSubmissionState(SubmissionState.VALIDATING);
    setAnimationState(FeedbackAnimationState.SCANNING);
    setFeedbackErrorMessage('');

    const startTimeMs = Date.now();

    try {
      await onBeforeSubmit();
      const result = await clientGateway.submitFeedback(draft);

      const elapsed = Date.now() - startTimeMs;
      if (elapsed < MIN_SCAN_ANIMATION_MS) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIN_SCAN_ANIMATION_MS - elapsed)
        );
      }

      setProgress(result.progress);
      setLastSubmissionResult(result);
      onProgressLoaded?.(result.progress);

      if (result.submission.id !== UNPERSISTED_SUBMISSION_ID) {
        setSubmissions((prev) => [
          result.submission,
          ...prev.filter((item) => item.id !== result.submission.id),
        ]);
      }

      if (result.moderation.status === ModerationStatus.APPROVED) {
        setDraft((prev) => ({
          ...createEmptyDraft(),
          category: prev.category,
          appArea: prev.appArea,
        }));
        setSubmissionState(SubmissionState.APPROVED);
        setAnimationState(FeedbackAnimationState.CELEBRATING);
        onFeedbackApproved(result);
      } else {
        setSubmissionState(SubmissionState.REJECTED);
        setAnimationState(FeedbackAnimationState.NEEDS_ADJUSTMENT);
        onFeedbackRejected(result.moderation.rejectionReason);
      }
    } catch (err) {
      setSubmissionState(SubmissionState.ERROR);
      setAnimationState(FeedbackAnimationState.NEEDS_ADJUSTMENT);
      setFeedbackErrorMessage(
        err instanceof Error
          ? err.message
          : 'Erro de conexão ao enviar seu relato. Tente novamente.'
      );
    }
  }, [
    submissionState,
    onBeforeSubmit,
    clientGateway,
    draft,
    onProgressLoaded,
    onFeedbackApproved,
    onFeedbackRejected,
  ]);

  return {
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
  };
}
