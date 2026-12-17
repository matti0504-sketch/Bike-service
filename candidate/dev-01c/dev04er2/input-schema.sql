CREATE TABLE device (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE, due INTEGER, next_try INTEGER, touched INTEGER NOT NULL);
CREATE INDEX device_next ON device (next_try);
CREATE INDEX device_touched ON device (touched);
