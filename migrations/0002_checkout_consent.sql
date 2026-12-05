CREATE TABLE IF NOT EXISTS novixa_live_order_consent (
 order_id TEXT PRIMARY KEY REFERENCES novixa_live_orders(id) ON DELETE CASCADE,
 policy_version TEXT NOT NULL,
 accepted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
