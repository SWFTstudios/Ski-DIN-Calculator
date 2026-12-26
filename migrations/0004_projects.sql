-- Edit projects (a recorded run and its edit) are kept beside clips. ref is the run it belongs to, so saving again replaces it.
ALTER TABLE clips ADD COLUMN name TEXT NOT NULL DEFAULT '';
ALTER TABLE clips ADD COLUMN ref TEXT;
