const Stripe = require('stripe');
const config = require('../config');

const stripe = new Stripe(config.stripe.secretKey);

async function createPaymentIntent({ attestation, amount, currency, stripeCustomerId, paymentMethodId }) {
  const params = {
    amount,
    currency: currency || 'usd',
    metadata: {
      agentshield_attestation_id: attestation.attestation_id,
      agentshield_agent_id: attestation.agent_id,
      agentshield_user_approved: attestation.status === 'approved' ? 'true' : 'false',
      agentshield_approved_at: attestation.approval?.approved_at || '',
    },
  };

  if (stripeCustomerId) params.customer = stripeCustomerId;
  if (paymentMethodId) params.payment_method = paymentMethodId;

  return stripe.paymentIntents.create(params);
}

async function submitDisputeEvidence(disputeId, evidenceText, customerCommunication) {
  return stripe.disputes.update(disputeId, {
    evidence: {
      uncategorized_text: evidenceText,
      customer_communication: customerCommunication,
    },
    submit: true,
  });
}

module.exports = { stripe, createPaymentIntent, submitDisputeEvidence };
