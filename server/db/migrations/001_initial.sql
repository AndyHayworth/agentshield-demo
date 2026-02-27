CREATE TABLE IF NOT EXISTS merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  api_key VARCHAR(64) UNIQUE NOT NULL,
  api_secret VARCHAR(64) NOT NULL,
  stripe_account_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attestations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID REFERENCES merchants(id),
  attestation_id VARCHAR(32) UNIQUE NOT NULL,
  agent_id VARCHAR(255) NOT NULL,
  agent_platform VARCHAR(255),
  user_email VARCHAR(255) NOT NULL,
  user_id VARCHAR(255),
  purchase_description TEXT,
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'usd',
  merchant_name VARCHAR(255),
  authorization_method VARCHAR(50) DEFAULT 'explicit_approval',
  session_context JSONB,
  signature VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending_approval',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attestation_id VARCHAR(32) REFERENCES attestations(attestation_id),
  action VARCHAR(10) NOT NULL,
  ip_address INET,
  user_agent TEXT,
  acted_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID REFERENCES merchants(id),
  stripe_dispute_id VARCHAR(255) UNIQUE NOT NULL,
  stripe_charge_id VARCHAR(255),
  stripe_payment_intent_id VARCHAR(255),
  attestation_id VARCHAR(32) REFERENCES attestations(attestation_id),
  amount_cents INTEGER,
  currency VARCHAR(3),
  reason VARCHAR(100),
  status VARCHAR(50),
  auto_defended BOOLEAN DEFAULT FALSE,
  evidence_submitted JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
