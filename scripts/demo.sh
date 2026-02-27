#!/usr/bin/env bash
# AgentShield end-to-end demo script
set -e

BASE="http://localhost:3000"
KEY="demo_api_key_123"

echo "=== 1. Create Attestation ==="
RESPONSE=$(curl -s -X POST "$BASE/api/v1/attestations" \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "agent_openai_shopping_v2",
    "agent_platform": "OpenAI",
    "user_email": "buyer@example.com",
    "user_id": "usr_abc123",
    "purchase_intent": {
      "description": "Sony WH-1000XM5 Headphones",
      "amount_cents": 34999,
      "currency": "usd",
      "merchant_name": "TechGear Store"
    },
    "session_context": {
      "conversation_id": "conv_456",
      "user_instruction": "Buy me the best noise-canceling headphones under $400"
    }
  }')

echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
ATT_ID=$(echo "$RESPONSE" | grep -o '"attestation_id":"[^"]*"' | cut -d'"' -f4)
APPROVAL_URL=$(echo "$RESPONSE" | grep -o '"approval_url":"[^"]*"' | cut -d'"' -f4)

echo ""
echo "=== 2. Open approval URL in your browser ==="
echo "  $APPROVAL_URL"
echo ""
read -p "Press Enter after approving in the browser..."

echo ""
echo "=== 3. Check Attestation Status ==="
curl -s "$BASE/api/v1/attestations/$ATT_ID" \
  -H "Authorization: Bearer $KEY" | python3 -m json.tool 2>/dev/null

echo ""
echo "=== 4. Create Payment Intent ==="
curl -s -X POST "$BASE/api/v1/payment-intents" \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d "{\"attestation_id\": \"$ATT_ID\", \"amount\": 34999, \"currency\": \"usd\"}" \
  | python3 -m json.tool 2>/dev/null

echo ""
echo "=== 5. To simulate a dispute, run: ==="
echo "  stripe trigger charge.dispute.created"
echo ""
echo "=== 6. Check the dashboard: http://localhost:5173/dashboard ==="
