-- =============================================================================
-- 007_session.sql  —  Session store for express-session + connect-pg-simple.
--
-- This is the exact table layout connect-pg-simple expects (its table.sql),
-- with the default name "session". Keeping sessions in Postgres (not server
-- memory) means a user stays signed in when the load balancer sends them to
-- the other Elastic Beanstalk instance, and a lost phone's session can be ended
-- by deleting its row. IF NOT EXISTS makes this safe even if the app was
-- started once with createTableIfMissing: true before migrations ran.
-- =============================================================================

CREATE TABLE IF NOT EXISTS "session" (
  "sid"    VARCHAR NOT NULL COLLATE "default",
  "sess"   JSON NOT NULL,
  "expire" TIMESTAMP(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- connect-pg-simple prunes expired rows with "DELETE ... WHERE expire < NOW()".
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
