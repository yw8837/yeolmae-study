CREATE TABLE learners (
 id INTEGER PRIMARY KEY, provider TEXT NOT NULL, subject TEXT NOT NULL,
 nickname TEXT NOT NULL DEFAULT '', joined INTEGER NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 0, progress BLOB, updated INTEGER,
 UNIQUE(provider,subject)
);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, learner INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE challenges (learner INTEGER NOT NULL REFERENCES learners(id) ON DELETE CASCADE, day TEXT NOT NULL, correct INTEGER NOT NULL, PRIMARY KEY(learner,day));
CREATE INDEX challenge_date ON challenges(day,learner);
