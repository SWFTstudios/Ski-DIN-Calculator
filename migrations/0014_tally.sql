-- How many visits the landing page gets, and how many end with the game on a device (src/tally.js). Only sums a day: nothing about who. Apply before deploying.
CREATE TABLE tally (day TEXT NOT NULL, name TEXT NOT NULL, device TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, name, device));
