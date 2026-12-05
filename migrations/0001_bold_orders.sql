CREATE TABLE IF NOT EXISTS bold_orders (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  product_cop INTEGER NOT NULL CHECK (product_cop > 0),
  shipping_cop INTEGER NOT NULL CHECK (shipping_cop >= 0),
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','paid')),
  bold_payment_id TEXT UNIQUE,
  notified_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS bold_email_outbox (
  order_id TEXT PRIMARY KEY REFERENCES bold_orders(id),
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','sending','sent')),
  claimed_at INTEGER,
  sent_at INTEGER
);
CREATE TRIGGER IF NOT EXISTS bold_paid_outbox
AFTER UPDATE OF state ON bold_orders
WHEN OLD.state = 'pending' AND NEW.state = 'paid'
BEGIN
 INSERT OR IGNORE INTO bold_email_outbox (order_id) VALUES (NEW.id);
END;
