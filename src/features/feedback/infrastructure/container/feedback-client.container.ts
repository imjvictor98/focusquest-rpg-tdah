import { HttpFeedbackClientGateway } from '../gateways/http-feedback-client.gateway';
import { ProgressiveFeedbackRewardCalculator } from '../rewards/progressive-feedback-reward.calculator';

export const feedbackClientGateway = new HttpFeedbackClientGateway();
export const feedbackRewardCalculator = new ProgressiveFeedbackRewardCalculator();
