const express = require('express');
const router = express.Router();
const { requireApiKey } = require('../middleware/auth');
const { createAttestation, getAttestation } = require('../services/attestation');

router.post('/', requireApiKey, async (req, res, next) => {
  const { agent_id, user_email, purchase_intent } = req.body;

  if (!agent_id || !user_email || !purchase_intent?.amount_cents) {
    return res.status(400).json({ error: 'Missing required fields: agent_id, user_email, purchase_intent.amount_cents' });
  }

  try {
    const attestation = await createAttestation(req.merchant.id, req.body);
    console.log(`[Attestation] Created ${attestation.attestation_id} — Approval URL: ${attestation.approval_url}`);
    res.status(201).json(attestation);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireApiKey, async (req, res, next) => {
  try {
    const attestation = await getAttestation(req.params.id);
    if (!attestation) return res.status(404).json({ error: 'Attestation not found' });
    res.json(attestation);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
