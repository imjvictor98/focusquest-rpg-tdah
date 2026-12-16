import { FeedbackAnimationState } from '../../domain/enums/feedback-animation-state.enum';
import { FeedbackArea } from '../../domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../../domain/enums/feedback-category.enum';
import { FeedbackHistoryLoadState } from '../../domain/enums/feedback-history-load-state.enum';
import { FeedbackModalTab } from '../../domain/enums/feedback-modal-tab.enum';
import { SubmissionState } from '../../domain/enums/submission-state.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { FeedbackDraft } from '../../domain/interfaces/feedback-draft.interface';
import { FeedbackEntry } from '../../domain/interfaces/feedback-entry.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';

export interface UseFeedbackSystemResult {
  draft: FeedbackDraft;
  activeTab: FeedbackModalTab;
  submissionState: SubmissionState;
  animationState: FeedbackAnimationState;
  historyLoadState: FeedbackHistoryLoadState;
  progress: ContributorProgress;
  submissions: FeedbackEntry[];
  lastSubmissionResult: SubmitFeedbackResult;
  feedbackErrorMessage: string;
  historyErrorMessage: string;
  setCategory: (category: FeedbackCategory) => void;
  setAppArea: (area: FeedbackArea) => void;
  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  setActiveTab: (tab: FeedbackModalTab) => void;
  submitDraft: () => Promise<void>;
  resetForNewSubmission: () => void;
  reloadOverview: () => Promise<void>;
}
