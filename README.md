# AgentShield

**Agent Purchase Attestation & Chargeback Defense for Stripe Merchants**

AI agents are increasingly making purchases on behalf of users. When an agent-initiated charge appears on a credit card statement, users may not recognize it and file a chargeback. 

AgentShield is a lightweight middleware service that sits between AI agents and Stripe. It creates a verifiable chain of authorization for every agent-initiated purchase and auto-generates evidence packages when chargebacks occur.

---

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│  AI Agent   │────▶│   AgentShield    │────▶│   Stripe    │
│  (buyer)    │     │   Middleware     │     │   API       │
└─────────────┘     └──────┬───────────┘     └──────┬──────┘
                           │                        │
                    ┌──────▼───────────┐            │
                    │   PostgreSQL     │            │
                    │  (attestations,  │            │
                    │   approvals,     │            │
                    │   disputes)      │            │
                    └──────┬───────────┘            │
                           │                        │
                    ┌──────▼───────────┐     ┌──────▼──────┐
                    │  Merchant        │     │  Webhooks   │
                    │  Dashboard       │     │ (disputes)  │
                    │  (React SPA)     │     └─────────────┘
                    └──────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| API Server | Node.js + Express |
| Database | PostgreSQL |
| Frontend | React + Vite + Tailwind CSS |
| Payments | Stripe API (test mode) |
| Auth | API key-based (MVP) |

---

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- [Stripe CLI](https://stripe.com/docs/stripe-cli)

### 1. Clone and install

```bash
git clone https://github.com/your-username/agentshield.git
cd agentshield
npm install
cd dashboard && npm install && cd ..
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env`:

| Variable | Where to get it |
|----------|----------------|
| `DATABASE_URL` | Your local Postgres connection string |
| `STRIPE_SECRET_KEY` | [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys) → Secret key |
| `STRIPE_WEBHOOK_SECRET` | Output of `stripe listen` (see step 4) |
| `MERCHANT_API_SECRET` | Any random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

### 3. Set up the database

```bash
createdb agentshield
npm run setup   # runs migrations + seeds demo data
```

### 4. Start all three services

```bash
# Terminal 1 — API server
npm run dev

# Terminal 2 — React dashboard
cd dashboard && npm run dev

# Terminal 3 — Stripe webhook forwarding
stripe listen --forward-to localhost:3000/api/v1/webhooks/stripe
```

Open **http://localhost:5173** for the dashboard.

---

## Demo Flow

```bash
# 1. Create an attestation (agent calls this before purchasing)
curl -X POST http://localhost:3000/api/v1/attestations \
  -H "Authorization: Bearer demo_api_key_123" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "agent_openai_shopping_v2",
    "agent_platform": "OpenAI",
    "user_email": "buyer@example.com",
    "purchase_intent": {
      "description": "Sony WH-1000XM5 Headphones",
      "amount_cents": 34999,
      "currency": "usd",
      "merchant_name": "TechGear Store"
    },
    "session_context": {
      "user_instruction": "Buy me the best noise-canceling headphones under $400"
    }
  }'

# 2. Open the returned approval_url in your browser and click Approve

# 3. Check approval status
curl http://localhost:3000/api/v1/attestations/<attestation_id> \
  -H "Authorization: Bearer demo_api_key_123"

# 4. Create a payment with the attestation metadata attached
curl -X POST http://localhost:3000/api/v1/payment-intents \
  -H "Authorization: Bearer demo_api_key_123" \
  -H "Content-Type: application/json" \
  -d '{"attestation_id": "<attestation_id>", "amount": 34999, "currency": "usd"}'

# 5. Simulate a dispute
stripe trigger charge.dispute.created

# 6. Check the dashboard for auto-defense results
#    → http://localhost:5173/dashboard/disputes
```

Or run the full script: `bash scripts/demo.sh`

---

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/v1/attestations` | API key | Create attestation |
| `GET` | `/api/v1/attestations/:id` | API key | Get attestation + approval status |
| `GET` | `/api/v1/approve/:id` | None | Render user approval page |
| `POST` | `/api/v1/approve/:id` | None | Submit approval or denial |
| `POST` | `/api/v1/payment-intents` | API key | Create Stripe PaymentIntent with attestation metadata |
| `POST` | `/api/v1/webhooks/stripe` | Stripe sig | Handle dispute webhooks + auto-submit evidence |
| `GET` | `/api/v1/dashboard/stats` | API key | Summary stats |
| `GET` | `/api/v1/dashboard/attestations` | API key | List attestations |
| `GET` | `/api/v1/dashboard/disputes` | API key | List disputes |

All authenticated endpoints require `Authorization: Bearer <api_key>`.

Demo API key (seeded): `demo_api_key_123`

---

## How Chargeback Defense Works

1. Stripe fires `charge.dispute.created` webhook
2. AgentShield extracts `agentshield_attestation_id` from the charge metadata
3. Looks up the full attestation + user approval record
4. Assembles a text evidence package containing:
   - The original user instruction to the agent
   - Attestation creation timestamp and signature
   - User approval timestamp, IP address, and user-agent
5. Submits evidence via `stripe.disputes.update()` with `submit: true`
6. Logs result to the disputes table

---

## MVP Limitations

- Single-merchant only (no multi-tenancy)
- Stripe test mode — no real money
- No email delivery — approval URL is returned in the API response
- Agent identity is self-reported (no cryptographic verification from agent platform)
- No auth on the dashboard (add before any production use)
