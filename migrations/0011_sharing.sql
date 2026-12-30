-- Players' reviews of the game, and who asked for news and early versions (src/feedback.js). Apply before deploying.
CREATE TABLE game_reviews (
  id TEXT PRIMARY KEY,           -- a hash of a random key kept on the device, so sending again replaces your review. Never an account.
  stars INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL
);
CREATE INDEX game_reviews_at ON game_reviews(at);
CREATE TABLE testers (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, at INTEGER NOT NULL); -- they said yes to emails, and when
ALTER TABLE logins ADD COLUMN beta INTEGER NOT NULL DEFAULT 0; -- ticked the box while signing in. It counts once they have opened that email
