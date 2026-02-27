const express = require('express');
const router = express.Router();
const { requireApiKey } = require('../middleware/auth');
const { getAttestation } = require('../services/attestation');
const { createPaymentIntent } = require('../services/stripe');

router.post('/', requireApiKey, async (req, res, next) => {
  const { attestation_id, amount, currency, stripe_customer_id, payment_method_id } = req.body;

  if (!attestation_id || !amount) {
    return res.status(400).json({ error: 'Missing required fields: attestation_id, amount' });
  }

  try {
    const attestation = await getAttestation(attestation_id);
    if (!attestation) return res.status(404).json({ error: 'Attestation not found' });
    if (attestation.status !== 'approved') {
      return res.status(400).json({ error: `Attestation is not approved (status: ${attestation.status})` });
    }

    const paymentIntent = await createPaymentIntent({
      attestation,
      amount,
      currency,
      stripeCustomerId: stripe_customer_id,
      paymentMethodId: payment_method_id,
    });

    res.status(201).json({
      payment_intent_id: paymentIntent.id,
      client_secret: paymentIntent.client_secret,
      status: paymentIntent.status,
      metadata: paymentIntent.metadata,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
