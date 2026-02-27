const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const fs = require('fs');
const path = require('path');

// Render the approval page
router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM attestations WHERE attestation_id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('<h1>Attestation not found</h1>');
    }

    const att = result.rows[0];

    // Auto-expire
    if (att.status === 'pending_approval' && new Date(att.expires_at) < new Date()) {
      await pool.query(
        `UPDATE attestations SET status = 'expired' WHERE attestation_id = $1`,
        [att.attestation_id]
      );
      att.status = 'expired';
    }

    const html = fs.readFileSync(path.join(__dirname, '../views/approve.html'), 'utf8');
    const amount = (att.amount_cents / 100).toFixed(2);
    const rendered = html
      .replace('{{ATTESTATION_ID}}', att.attestation_id)
      .replace('{{MERCHANT_NAME}}', att.merchant_name || 'Unknown Merchant')
      .replace('{{DESCRIPTION}}', att.purchase_description || 'Purchase')
      .replace('{{AMOUNT}}', `$${amount} ${(att.currency || 'usd').toUpperCase()}`)
      .replace('{{AGENT}}', `${att.agent_id}${att.agent_platform ? ' (' + att.agent_platform + ')' : ''}`)
      .replace('{{SHOW_BUTTONS}}', att.status === 'pending_approval' ? 'flex' : 'none')
      .replace('{{STATUS_CLASS}}', att.status === 'denied' ? 'denied' : att.status === 'expired' ? 'expired' : '')
      .replace('{{STATUS_MESSAGE}}', getStatusMessage(att.status));

    res.send(rendered);
  } catch (err) {
    next(err);
  }
});

// Handle approval/denial form submission
router.post('/:id', async (req, res, next) => {
  const action = req.body.action; // 'approved' or 'denied'
  if (!['approved', 'denied'].includes(action)) {
    return res.status(400).send('Invalid action');
  }

  try {
    const result = await pool.query(
      `SELECT * FROM attestations WHERE attestation_id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).send('Not found');
    const att = result.rows[0];

    if (att.status !== 'pending_approval') {
      return res.redirect(`/api/v1/approve/${req.params.id}`);
    }

    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];

    await pool.query(
      `INSERT INTO approvals (attestation_id, action, ip_address, user_agent) VALUES ($1, $2, $3, $4)`,
      [att.attestation_id, action, ipAddress, userAgent]
    );

    await pool.query(
      `UPDATE attestations SET status = $1 WHERE attestation_id = $2`,
      [action, att.attestation_id]
    );

    res.redirect(`/api/v1/approve/${req.params.id}`);
  } catch (err) {
    next(err);
  }
});

function getStatusMessage(status) {
  switch (status) {
    case 'approved': return 'You approved this purchase.';
    case 'denied': return 'You denied this purchase.';
    case 'expired': return 'This approval request has expired.';
    default: return '';
  }
}

module.exports = router;
