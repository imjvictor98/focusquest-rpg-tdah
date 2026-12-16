import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

export type SqlClient = NeonQueryFunction<false, false>;

let cachedClient: SqlClient | null = null;
let cachedConnectionString: string | null = null;
let schemaInitPromise: Promise<void> | null = null;

function resolveDatabaseUrl(): string {
  const url =
    process.env.DATABASE_URL?.trim() ||
    process.env.NETLIFY_DATABASE_URL?.trim() ||
    '';

  if (!url) {
    throw new Error(
      'DATABASE_URL não configurada. Defina a variável DATABASE_URL no arquivo .env (local) ou nas Environment Variables da Netlify.'
    );
  }

  return url;
}

export function getSql(): SqlClient {
  const url = resolveDatabaseUrl();
  if (!cachedClient || cachedConnectionString !== url) {
    cachedClient = neon(url);
    cachedConnectionString = url;
    schemaInitPromise = null;
  }
  return cachedClient;
}

export async function ensureSchema(): Promise<SqlClient> {
  const sql = getSql();

  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          password_hash TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS passkeys (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          public_key TEXT NOT NULL,
          counter BIGINT NOT NULL DEFAULT 0,
          device_type TEXT NOT NULL DEFAULT 'singleDevice',
          backed_up BOOLEAN NOT NULL DEFAULT FALSE,
          transports TEXT[] NOT NULL DEFAULT '{}',
          aaguid TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_used_at TIMESTAMPTZ
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_passkeys_user_id ON passkeys(user_id)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS webauthn_challenges (
          id TEXT PRIMARY KEY,
          challenge TEXT NOT NULL,
          type TEXT NOT NULL,
          user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
          payload JSONB,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_expires_at
          ON webauthn_challenges(expires_at)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          token_hash TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          user_agent TEXT,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS game_states (
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          state JSONB NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS feedback_submissions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          category TEXT NOT NULL
            CHECK (category IN ('BUG_REPORT', 'IMPROVEMENT', 'UX_IDEA')),
          app_area TEXT NOT NULL DEFAULT 'UNSPECIFIED'
            CHECK (app_area IN (
              'UNSPECIFIED',
              'QUEST_BOARD',
              'BOSS_BATTLE',
              'TUNNEL_MODE',
              'BRAIN_DUMP',
              'REWARD_SHOP',
              'ONBOARDING',
              'GENERAL'
            )),
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          content_hash TEXT NOT NULL,
          moderation_status TEXT NOT NULL DEFAULT 'PENDING'
            CHECK (moderation_status IN ('PENDING', 'APPROVED', 'REJECTED')),
          rejection_reason TEXT NOT NULL DEFAULT 'NONE'
            CHECK (rejection_reason IN (
              'NONE',
              'CATEGORY_UNSELECTED',
              'TOO_SHORT',
              'GIBBERISH',
              'PROFANITY',
              'OFF_TOPIC',
              'DUPLICATE',
              'RATE_LIMITED'
            )),
          moderation_score NUMERIC(4, 3) NOT NULL DEFAULT 0.000,
          moderation_source TEXT NOT NULL DEFAULT 'HEURISTIC'
            CHECK (moderation_source IN ('HEURISTIC')),
          issue_resolution_status TEXT NOT NULL DEFAULT 'OPEN'
            CHECK (issue_resolution_status IN (
              'OPEN',
              'ACKNOWLEDGED',
              'IN_PROGRESS',
              'RESOLVED',
              'WONT_FIX'
            )),
          reward_grant_status TEXT NOT NULL DEFAULT 'NONE'
            CHECK (reward_grant_status IN ('NONE', 'GRANTED', 'DAILY_CAP_REACHED')),
          xp_awarded INTEGER NOT NULL DEFAULT 0,
          coins_awarded INTEGER NOT NULL DEFAULT 0,
          applied_tier TEXT NOT NULL DEFAULT 'NONE'
            CHECK (applied_tier IN (
              'NONE',
              'SCOUT',
              'BUG_HUNTER',
              'CODE_GUARDIAN',
              'COMMUNITY_LEGEND'
            )),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_feedback_submissions_user_created
          ON feedback_submissions(user_id, created_at DESC)
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_feedback_submissions_user_hash
          ON feedback_submissions(user_id, content_hash)
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_feedback_submissions_triage
          ON feedback_submissions(moderation_status, issue_resolution_status, created_at DESC)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS feedback_moderation_logs (
          id TEXT PRIMARY KEY,
          submission_id TEXT NOT NULL REFERENCES feedback_submissions(id) ON DELETE CASCADE,
          rule_name TEXT NOT NULL,
          decision TEXT NOT NULL
            CHECK (decision IN ('PASSED', 'FLAGGED', 'REJECTED')),
          rejection_reason TEXT NOT NULL DEFAULT 'NONE'
            CHECK (rejection_reason IN (
              'NONE',
              'CATEGORY_UNSELECTED',
              'TOO_SHORT',
              'GIBBERISH',
              'PROFANITY',
              'OFF_TOPIC',
              'DUPLICATE',
              'RATE_LIMITED'
            )),
          confidence_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
          details JSONB NOT NULL DEFAULT '{}'::jsonb,
          evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_feedback_moderation_logs_submission
          ON feedback_moderation_logs(submission_id)
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS contributor_progress (
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          approved_count INTEGER NOT NULL DEFAULT 0,
          rejected_count INTEGER NOT NULL DEFAULT 0,
          total_feedback_xp INTEGER NOT NULL DEFAULT 0,
          total_feedback_coins INTEGER NOT NULL DEFAULT 0,
          contributor_tier TEXT NOT NULL DEFAULT 'NONE'
            CHECK (contributor_tier IN (
              'NONE',
              'SCOUT',
              'BUG_HUNTER',
              'CODE_GUARDIAN',
              'COMMUNITY_LEGEND'
            )),
          daily_rewarded_count INTEGER NOT NULL DEFAULT 0,
          daily_window_date TEXT NOT NULL DEFAULT 'UNSET',
          last_submission_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }

  await schemaInitPromise;
  return sql;
}
