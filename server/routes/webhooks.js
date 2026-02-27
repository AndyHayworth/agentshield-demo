const express = require('express');
const router = express.Router();
const config = require('../config');
const { pool } = require('../db/connection');
const { stripe } = require('../services/stripe');
const { buildEvidenceText } = require('../services/evidence');

router.post('/stripe', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'charge.dispute.created') {
    const dispute = event.data.object;
    await handleDisputeCreated(dispute);
  }

  res.json({ received: true });
});

async function handleDisputeCreated(dispute) {
  console.log(`[Dispute] Received: ${dispute.id}`);

  // Retrieve the charge to get metadata
  let charge;
  try {
    charge = await stripe.charges.retrieve(dispute.charge);
  } catch (err) {
    console.error('[Dispute] Could not retrieve charge:', err.message);
    return;
  }

  const attestationId = charge.metadata?.agentshield_attestation_id;

  // Find the merchant (fall back to first merchant for single-merchant MVP)
  const merchantResult = await pool.query(`SELECT id FROM merchants LIMIT 1`);
  const merchantId = merchantResult.rows[0]?.id || null;

  // Create dispute record
  try {
    await pool.query(
      `INSERT INTO disputes
         (merchant_id, stripe_dispute_id, stripe_charge_id, stripe_payment_intent_id,
          attestation_id, amount_cents, currency, reason, status, auto_defended)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)
       ON CONFLICT (stripe_dispute_id) DO NOTHING`,
      [
        merchantId,
        dispute.id,
        dispute.charge,
        dispute.payment_intent || null,
        attestationId || null,
        dispute.amount,
        dispute.currency,
        dispute.reason,
        dispute.status,
      ]
    );
  } catch (err) {
    console.error('[Dispute] DB insert failed:', err.message);
  }

  if (!attestationId) {
    console.warn(`[Dispute] ${dispute.id} — No attestation ID in charge metadata. Flagging for manual review.`);
    return;
  }

  // Look up attestation + approval
  const attResult = await pool.query(
    `SELECT a.*, ap.action, ap.ip_address, ap.user_agent, ap.acted_at
     FROM attestations a
     LEFT JOIN approvals ap ON ap.attestation_id = a.attestation_id
     WHERE a.attestation_id = $1`,
    [attestationId]
  );

  if (attResult.rows.length === 0) {
    console.warn(`[Dispute] Attestation ${attestationId} not found in DB.`);
    return;
  }

  const att = attResult.rows[0];
  const approval = att.action ? { action: att.action, ip_address: att.ip_address, user_agent: att.user_agent, acted_at: att.acted_at } : null;
  const evidenceText = buildEvidenceText(att, approval);

  // Submit evidence to Stripe
  try {
    const updated = await stripe.disputes.update(dispute.id, {
      evidence: {
        uncategorized_text: evidenceText,
        customer_communication: approval
          ? `User approved purchase at ${approval.acted_at} from IP ${approval.ip_address}`
          : 'Attestation created but no approval record found.',
        service_documentation: att.session_context
          ? JSON.stringify(att.session_context, null, 2)
          : 'No session context available.',
      },
      submit: true,
    });

    await pool.query(
      `UPDATE disputes
       SET auto_defended = true, status = $1, evidence_submitted = $2, updated_at = NOW()
       WHERE stripe_dispute_id = $3`,
      [updated.status, JSON.stringify(updated.evidence), dispute.id]
    );

    console.log(`[Dispute] ${dispute.id} — Evidence submitted. Status: ${updated.status}`);
  } catch (err) {
    console.error(`[Dispute] Evidence submission failed:`, err.message);
  }
}

module.exports = router;
