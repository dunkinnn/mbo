-- Stores only a hash of the login token, so a leaked table cannot be used to sign in.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES owner_users (id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

-- Counts tries per visitor for the login, lookup and payment limits.
CREATE TABLE attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
