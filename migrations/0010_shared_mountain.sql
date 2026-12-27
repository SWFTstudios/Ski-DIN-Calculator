-- What someone has settled before riding with strangers (src/entry.js). No birthday: only which side of 18 they said they are.
CREATE TABLE shared_entry (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  band TEXT NOT NULL,           -- 'adult', 'teen' (13 to 17), or 'young' (said under 13: never let in)
  aged INTEGER NOT NULL,        -- when they answered
  rules TEXT, agreed INTEGER,   -- which version of the rules they said yes to, and when
  parent TEXT,                  -- a teen's parent: the address we wrote to
  token TEXT UNIQUE,            -- a hash of the link we sent there
  asked INTEGER, parent_rules TEXT, allowed INTEGER, -- when we wrote, which version the parent said yes to, and when
  lobby TEXT                    -- the shared mountain they were last put on, so they can be taken off it
);
