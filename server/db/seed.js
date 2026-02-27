const crypto = require('crypto');
const { pool } = require('./connection');

async function seed() {
  const apiKey = 'demo_api_key_123';
  const apiSecret = crypto.randomBytes(32).toString('hex');

  try {
    // Upsert demo merchant
    const result = await pool.query(
      `INSERT INTO merchants (name, email, api_key, api_secret)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (api_key) DO UPDATE SET name = EXCLUDED.name
       RETURNING *`,
      ['TechGear Store (Demo)', 'merchant@techgear.demo', apiKey, apiSecret]
    );
    const merchant = result.rows[0];
    console.log('Demo merchant created/updated:');
    console.log(`  ID:      ${merchant.id}`);
    console.log(`  API Key: ${merchant.api_key}`);

    // Seed a handful of demo attestations
    const statuses = ['approved', 'approved', 'denied', 'expired', 'pending_approval'];
    const agents = ['agent_openai_shopping_v2', 'agent_anthropic_buyer_v1', 'agent_gemini_travel_v1'];
    const users = ['alice@example.com', 'bob@example.com', 'carol@example.com'];

    for (let i = 0; i < 5; i++) {
      const attId = `att_demo_${String(i + 1).padStart(4, '0')}`;
      const status = statuses[i];
      const expiresAt = new Date(Date.now() + (status === 'pending_approval' ? 3600000 : -1000));
      const createdAt = new Date(Date.now() - (i + 1) * 3600000 * 6);
      const signature = crypto
        .createHmac('sha256', apiSecret)
        .update(attId)
        .digest('hex');

      await pool.query(
        `INSERT INTO attestations
           (merchant_id, attestation_id, agent_id, agent_platform, user_email, user_id,
            purchase_description, amount_cents, currency, merchant_name,
            session_context, signature, status, expires_at, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (attestation_id) DO NOTHING`,
        [
          merchant.id,
          attId,
          agents[i % agents.length],
          'Demo Platform',
          users[i % users.length],
          `usr_demo_${i}`,
          'Sony WH-1000XM5 Headphones',
          34999,
          'usd',
          'TechGear Store',
          JSON.stringify({ conversation_id: `conv_demo_${i}`, user_instruction: 'Buy the best headphones under $400' }),
          signature,
          status,
          expiresAt,
          createdAt,
        ]
      );

      // Add approval record for approved attestations
      if (status === 'approved') {
        await pool.query(
          `INSERT INTO approvals (attestation_id, action, ip_address, user_agent, acted_at)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT DO NOTHING`,
          [attId, 'approved', '192.168.1.100', 'Mozilla/5.0 (Demo)', new Date(createdAt.getTime() + 120000)]
        ).catch(() => {}); // ignore duplicate on re-seed
      }
    }

    // Seed a demo dispute
    await pool.query(
      `INSERT INTO disputes
         (merchant_id, stripe_dispute_id, stripe_charge_id, attestation_id,
          amount_cents, currency, reason, status, auto_defended)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (stripe_dispute_id) DO NOTHING`,
      [
        merchant.id,
        'dp_demo_0001',
        'ch_demo_0001',
        'att_demo_0001',
        34999,
        'usd',
        'product_not_received',
        'under_review',
        true,
      ]
    );

    console.log('Demo data seeded successfully.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
