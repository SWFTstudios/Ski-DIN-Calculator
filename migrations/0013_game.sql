-- The full game, bought once, beside SWFT SNOW Pro. 'all' is the full game with Pro in it. Needs 0006.
ALTER TABLE purchases ADD COLUMN item TEXT NOT NULL DEFAULT 'pro'; -- pro, game or all
ALTER TABLE asks ADD COLUMN item TEXT NOT NULL DEFAULT 'pro';
