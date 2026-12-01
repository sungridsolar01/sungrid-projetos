CREATE TABLE IF NOT EXISTS referrals (
  code TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  studio TEXT NOT NULL,
  UNIQUE (email, studio)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('projeto', 'contato')),
  payload TEXT NOT NULL,
  report TEXT,
  photo BLOB
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS submissions_by_date ON submissions(created_at DESC, id DESC);
