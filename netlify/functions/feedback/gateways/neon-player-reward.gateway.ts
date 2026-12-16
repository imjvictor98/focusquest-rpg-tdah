import { IPlayerRewardGateway } from '../../../../src/features/feedback/domain/interfaces/player-reward-gateway.interface';
import { PlayerRewardGrantOutcome } from '../../../../src/features/feedback/domain/interfaces/player-reward-grant-outcome.interface';
import { AppState } from '../../../../src/types';
import { SqlClient } from '../../_lib/db';
import {
  createServerInitialState,
  isValidAppState,
  normalizeAppState,
} from '../../_lib/seedState';
import { DbGameStateRow } from '../interfaces/db-game-state-row.interface';

function calculateXpToNextLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.25, Math.max(1, level) - 1));
}

export class NeonPlayerRewardGateway implements IPlayerRewardGateway {
  constructor(private readonly sql: SqlClient) {}

  public async grantReward(
    userId: string,
    xpAwarded: number,
    coinsAwarded: number
  ): Promise<PlayerRewardGrantOutcome> {
    const rows = (await this.sql`
      SELECT state, version
      FROM game_states
      WHERE user_id = ${userId}
      LIMIT 1
    `) as DbGameStateRow[];

    const baseState: AppState =
      rows.length > 0 && isValidAppState(rows[0].state)
        ? normalizeAppState(rows[0].state)
        : createServerInitialState();

    let level = Math.max(1, baseState.player.level);
    let currentXp = Math.max(0, baseState.player.currentXp) + Math.max(0, xpAwarded);
    let xpToNextLevel =
      baseState.player.xpToNextLevel > 0
        ? baseState.player.xpToNextLevel
        : calculateXpToNextLevel(level);
    let leveledUp = false;

    while (currentXp >= xpToNextLevel) {
      currentXp -= xpToNextLevel;
      level += 1;
      xpToNextLevel = calculateXpToNextLevel(level);
      leveledUp = true;
    }

    const updatedState: AppState = {
      ...baseState,
      player: {
        ...baseState.player,
        level,
        currentXp,
        xpToNextLevel,
        coins: Math.max(0, baseState.player.coins) + Math.max(0, coinsAwarded),
      },
    };

    await this.sql`
      INSERT INTO game_states (user_id, state, version, updated_at)
      VALUES (${userId}, ${JSON.stringify(updatedState)}::jsonb, 1, NOW())
      ON CONFLICT (user_id) DO UPDATE
      SET
        state = EXCLUDED.state,
        version = game_states.version + 1,
        updated_at = NOW()
    `;

    return {
      leveledUp,
      newLevel: leveledUp ? level : 0,
    };
  }
}
