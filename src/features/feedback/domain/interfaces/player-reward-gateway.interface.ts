import { PlayerRewardGrantOutcome } from './player-reward-grant-outcome.interface';

export interface IPlayerRewardGateway {
  grantReward(
    userId: string,
    xpAwarded: number,
    coinsAwarded: number
  ): Promise<PlayerRewardGrantOutcome>;
}
