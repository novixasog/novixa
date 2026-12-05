CREATE TABLE IF NOT EXISTS novixa_live_orders (
 id TEXT PRIMARY KEY,
 access_hash TEXT NOT NULL,
 items TEXT NOT NULL,
 subtotal INTEGER NOT NULL CHECK(subtotal > 0),
 shipping INTEGER CHECK(shipping IS NULL OR shipping >= 0),
 delivery_days INTEGER CHECK(delivery_days IS NULL OR delivery_days BETWEEN 1 AND 60),
 state TEXT NOT NULL CHECK(state IN ('quote','quoted','paying','paid','shipped')),
 name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
 department TEXT NOT NULL, city TEXT NOT NULL, barrio TEXT NOT NULL, address TEXT NOT NULL,
 detail TEXT, guide TEXT, payment_ref TEXT UNIQUE, bold_transaction TEXT UNIQUE,
 checked_at INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS novixa_live_order_date ON novixa_live_orders(created_at);
