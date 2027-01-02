-- Paying without signing in first: Stripe asks for the email, and the account is made from it. Needs 0013.
-- The browser that paid holds the secret, and only its hash is kept. It signs that browser in once, and only into an account this payment made.
CREATE TABLE buys (hash TEXT PRIMARY KEY, session TEXT NOT NULL, user_id TEXT REFERENCES users(id) ON DELETE CASCADE, entered INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
-- The payment that made this account, until somebody opens a sign-in email. Anybody can type any address when they pay.
ALTER TABLE users ADD COLUMN unproven TEXT;
