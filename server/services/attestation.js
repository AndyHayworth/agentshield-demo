const crypto = require('crypto');
const config = require('../config');
const { pool } = require('../db/connection');

function generateAttestationId() {
  return 'att_' + crypto.randomBytes(4).toString('hex');
}

function signAttestation(payload, secret) {
  return crypto
    .createHmac('sha256', secret || config.merchantApiSecret)
    .update(JSON.stringify(payload))
    .digest('hex');
}

async function createAttestation(merchantId, body) {
  const attestationId = generateAttestationId();
  const expiresAt = new Date(Date.now() + config.attestationTtlMinutes * 60 * 1000);

  const signPayload = {
    attestation_id: attestationId,
    agent_id: body.agent_id,
    user_email: body.user_email,
    amount_cents: body.purchase_intent.amount_cents,
    created_at: new Date().toISOString(),
  };

  const signature = signAttestation(signPayload);

  const result = await pool.query(
    `INSERT INTO attestations
       (merchant_id, attestation_id, agent_id, agent_platform, user_email, user_id,
        purchase_description, amount_cents, currency, merchant_name,
        authorization_method, session_context, signature, status, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pending_approval',$14)
     RETURNING *`,
    [
      merchantId,
      attestationId,
      body.agent_id,
      body.agent_platform || null,
      body.user_email,
      body.user_id || null,
      body.purchase_intent.description,
      body.purchase_intent.amount_cents,
      body.purchase_intent.currency || 'usd',
      body.purchase_intent.merchant_name || null,
      body.authorization_method || 'explicit_approval',
      body.session_context ? JSON.stringify(body.session_context) : null,
      signature,
      expiresAt,
    ]
  );

  const att = result.rows[0];
  return {
    attestation_id: att.attestation_id,
    signature: att.signature,
    status: att.status,
    approval_url: `http://localhost:${config.port}/api/v1/approve/${att.attestation_id}`,
    created_at: att.created_at,
    expires_at: att.expires_at,
  };
}

async function getAttestation(attestationId) {
  // Auto-expire on read
  await pool.query(
    `UPDATE attestations SET status = 'expired'
     WHERE attestation_id = $1 AND status = 'pending_approval' AND expires_at < NOW()`,
    [attestationId]
  );

  const result = await pool.query(
    `SELECT a.*, ap.action, ap.ip_address, ap.user_agent, ap.acted_at
     FROM attestations a
     LEFT JOIN approvals ap ON ap.attestation_id = a.attestation_id
     WHERE a.attestation_id = $1`,
    [attestationId]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  const response = {
    attestation_id: row.attestation_id,
    status: row.status,
    agent_id: row.agent_id,
    agent_platform: row.agent_platform,
    user_email: row.user_email,
    purchase_description: row.purchase_description,
    amount_cents: row.amount_cents,
    currency: row.currency,
    merchant_name: row.merchant_name,
    created_at: row.created_at,
    expires_at: row.expires_at,
  };

  if (row.action) {
    response.approval = {
      [`${row.action}_at`]: row.acted_at,
      ip_address: row.ip_address,
      user_agent: row.user_agent,
    };
  }

  return response;
}

module.exports = { createAttestation, getAttestation, signAttestation };
