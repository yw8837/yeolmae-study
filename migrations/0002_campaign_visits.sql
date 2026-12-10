CREATE TABLE IF NOT EXISTS campaign_visits (
  day TEXT NOT NULL,
  source TEXT NOT NULL,
  medium TEXT NOT NULL,
  campaign TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  visits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source, medium, campaign, content)
) WITHOUT ROWID;
