-- First version of the database.
-- Readable: accounts, public keys, open posts, reports, audit log.
-- Locked: dm_messages.body and dm_files hold ciphertext only.
-- Never edit this file after it has run on the live database. Add 0002_... instead.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  batch INTEGER NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'senior', 'class_rep', 'admin')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'removed')),
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE TABLE invites (
  code_hash TEXT PRIMARY KEY,
  batch INTEGER NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id),
  used_by TEXT REFERENCES users(id),
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  last_seen_at INTEGER,
  logged_out_at INTEGER
) STRICT;
CREATE INDEX devices_by_user ON devices(user_id);

-- One-time public keys. Give each one out once, then delete it.
CREATE TABLE key_packages (
  id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  body TEXT NOT NULL, -- KeyPackage, base64
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX key_packages_by_device ON key_packages(device_id);

CREATE TABLE channels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  batch INTEGER, -- NULL means the whole campus
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES channels(id),
  author_id TEXT NOT NULL REFERENCES users(id),
  parent_id TEXT REFERENCES posts(id), -- set for comments
  body TEXT NOT NULL,
  file_key TEXT, -- a photo or shared PDF in R2
  removed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX posts_by_channel ON posts(channel_id, created_at);

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id),
  post_id TEXT NOT NULL REFERENCES posts(id),
  reason TEXT NOT NULL,
  handled_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE TABLE dm_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id),
  receiver_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('invite', 'message')),
  body TEXT NOT NULL, -- ciphertext, base64
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  delivered_at INTEGER
) STRICT;
CREATE INDEX dm_waiting ON dm_messages(receiver_id, created_at) WHERE delivered_at IS NULL;

CREATE TABLE dm_files (
  file_key TEXT PRIMARY KEY, -- locked file in R2; its key travels inside the DM
  owner_id TEXT NOT NULL REFERENCES users(id),
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT,
  action TEXT NOT NULL, -- for example: login_failed, member_approved
  target TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
