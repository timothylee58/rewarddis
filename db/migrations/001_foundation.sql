-- Proposed PostgreSQL foundation. Not applied by the in-memory demo.
-- Apply through a migration runner when implementing the repository adapter.
BEGIN;

CREATE TABLE reward_sessions (
  id uuid PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  state_version integer NOT NULL DEFAULT 1 CHECK (state_version > 0),
  stage text NOT NULL CHECK (stage IN ('reward_style', 'direction', 'routine', 'recommendations', 'selected')),
  preferences jsonb NOT NULL CHECK (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX reward_sessions_expiry_idx ON reward_sessions (expires_at);

CREATE TABLE products (
  id text PRIMARY KEY,
  merchant_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  attributes jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(attributes) = 'array'),
  directions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(directions) = 'array'),
  active boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE offers (
  product_id text NOT NULL REFERENCES products(id),
  market text NOT NULL CHECK (market = 'SG'),
  currency text NOT NULL CHECK (currency = 'SGD'),
  price_minor integer NOT NULL CHECK (price_minor >= 0),
  availability text NOT NULL CHECK (availability IN ('in_stock', 'out_of_stock')),
  source_version text NOT NULL,
  checked_at timestamptz NOT NULL,
  PRIMARY KEY (product_id, market, currency)
);

CREATE TABLE recommendation_sets (
  id uuid PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES reward_sessions(id) ON DELETE CASCADE,
  state_version integer NOT NULL,
  ranker_version text NOT NULL,
  constraints_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, state_version)
);

CREATE TABLE recommendation_items (
  set_id uuid NOT NULL REFERENCES recommendation_sets(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id),
  rank smallint NOT NULL CHECK (rank BETWEEN 1 AND 3),
  price_minor integer NOT NULL CHECK (price_minor >= 0),
  checked_at timestamptz NOT NULL,
  rationale_evidence jsonb NOT NULL,
  PRIMARY KEY (set_id, product_id),
  UNIQUE (set_id, rank)
);

-- Later migrations must add variant-aware carts, quotes, checkout idempotency,
-- verified webhook events and orders before commerce features are enabled.
COMMIT;
