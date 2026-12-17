-- Disposable lab ONLY. No changes to the accepted device migration.
CREATE TABLE fp_gate (
 slot INTEGER PRIMARY KEY CHECK(slot=1),
 window_id TEXT NOT NULL,
 binding TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
 hold INTEGER NOT NULL DEFAULT 1 CHECK(hold IN (0,1)),
 delivery INTEGER NOT NULL DEFAULT 0 CHECK(delivery IN (0,1)),
 used INTEGER NOT NULL DEFAULT 0 CHECK(used BETWEEN 0 AND 3)
);
