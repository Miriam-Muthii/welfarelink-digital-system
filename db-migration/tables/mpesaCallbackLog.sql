CREATE TABLE mpesa_callbacks_log (
  id SERIAL PRIMARY KEY,
  checkout_request_id TEXT,
  payload JSONB NOT NULL,
  received_at TIMESTAMP DEFAULT NOW()
);
