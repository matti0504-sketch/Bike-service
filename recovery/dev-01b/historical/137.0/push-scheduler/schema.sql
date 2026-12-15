CREATE TABLE IF NOT EXISTS device (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  due INTEGER,
  next_try INTEGER,
  touched INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS device_next ON device (next_try);
CREATE INDEX IF NOT EXISTS device_touched ON device (touched);
