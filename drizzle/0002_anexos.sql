CREATE TABLE IF NOT EXISTS attachments (
  submission_id TEXT NOT NULL REFERENCES submissions(id),
  kind TEXT NOT NULL CHECK (kind IN ('conta', 'planta')),
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'application/pdf')),
  data BLOB NOT NULL,
  PRIMARY KEY (submission_id, kind)
);
