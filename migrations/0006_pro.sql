-- SWFT SNOW Pro, bought once. Pro is having a purchase that is still 'paid', so a refund or a dispute takes it back by itself. Nothing about the card is kept.
CREATE TABLE purchases (
  session TEXT PRIMARY KEY, user_id TEXT NOT NULL, payment TEXT, amount INTEGER NOT NULL, currency TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'paid', -- paid, refunded or disputed
  live INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL
);
CREATE INDEX purchases_user ON purchases(user_id);
CREATE INDEX purchases_payment ON purchases(payment);
-- The link a player opens or sends to a parent. Only its hash is kept.
CREATE TABLE asks (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, session TEXT, expires INTEGER NOT NULL);
CREATE INDEX asks_user ON asks(user_id);
