const express = require('express');
const cors = require('cors');
const config = require('./config');

const attestationsRouter = require('./routes/attestations');
const approvalsRouter = require('./routes/approvals');
const paymentsRouter = require('./routes/payments');
const webhooksRouter = require('./routes/webhooks');
const dashboardRouter = require('./routes/dashboard');
const { errorHandler } = require('./middleware/errors');

const app = express();

app.use(cors());

// Raw body needed for Stripe webhook signature verification
app.use('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use('/api/v1/attestations', attestationsRouter);
app.use('/api/v1/approve', approvalsRouter);
app.use('/api/v1/payment-intents', paymentsRouter);
app.use('/api/v1/webhooks', webhooksRouter);
app.use('/api/v1/dashboard', dashboardRouter);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`AgentShield server running on http://localhost:${config.port}`);
  console.log(`Dashboard: http://localhost:5173`);
});

module.exports = app;
