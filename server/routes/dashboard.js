const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const { requireApiKey } = require('../middleware/auth');

router.get('/stats', requireApiKey, async (req, res, next) => {
  try {
    const [attStats, disputeStats] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') AS total_24h,
          COUNT(*) FILTER (WHERE status = 'approved' AND created_at > NOW() - INTERVAL '24 hours') AS approved_24h,
          COUNT(*) FILTER (WHERE status IN ('pending_approval','approved','denied','expired')) AS total_all_time
        FROM attestations
        WHERE merchant_id = $1
      `, [req.merchant.id]),
      pool.query(`
        SELECT
          COUNT(*) AS total_disputes,
          COUNT(*) FILTER (WHERE auto_defended = true) AS auto_defended,
          COUNT(*) FILTER (WHERE status = 'needs_response') AS needs_response
        FROM disputes
        WHERE merchant_id = $1
      `, [req.merchant.id]),
    ]);

    const att = attStats.rows[0];
    const dis = disputeStats.rows[0];
    const approvalRate = att.total_24h > 0
      ? Math.round((att.approved_24h / att.total_24h) * 100)
      : 0;

    res.json({
      attestations_24h: parseInt(att.total_24h),
      approval_rate: approvalRate,
      active_disputes: parseInt(dis.needs_response),
      auto_defended: parseInt(dis.auto_defended),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/attestations', requireApiKey, async (req, res, next) => {
  const { status, limit = 50, offset = 0 } = req.query;
  try {
    let query = `
      SELECT attestation_id, agent_id, agent_platform, user_email, amount_cents,
             currency, status, created_at, expires_at
      FROM attestations
      WHERE merchant_id = $1
    `;
    const params = [req.merchant.id];

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);
    res.json({ attestations: result.rows, count: result.rowCount });
  } catch (err) {
    next(err);
  }
});

router.get('/disputes', requireApiKey, async (req, res, next) => {
  const { status, limit = 50, offset = 0 } = req.query;
  try {
    let query = `
      SELECT stripe_dispute_id, stripe_charge_id, attestation_id, amount_cents,
             currency, reason, status, auto_defended, created_at
      FROM disputes
      WHERE merchant_id = $1
    `;
    const params = [req.merchant.id];

    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);
    res.json({ disputes: result.rows, count: result.rowCount });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', requireApiKey, async (req, res) => {
  res.json({
    merchant_id: req.merchant.id,
    name: req.merchant.name,
    email: req.merchant.email,
    api_key: req.merchant.api_key,
    webhook_url: `http://localhost:3000/api/v1/webhooks/stripe`,
    stripe_account_id: req.merchant.stripe_account_id,
  });
});

module.exports = router;
