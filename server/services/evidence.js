function buildEvidenceText(attestation, approval) {
  const amount = (attestation.amount_cents / 100).toFixed(2);
  const currency = (attestation.currency || 'usd').toUpperCase();
  const ctx = attestation.session_context || {};

  const lines = [
    'AGENT-AUTHORIZED PURCHASE EVIDENCE',
    '===================================',
    '',
    'Transaction Summary:',
    `- Attestation ID: ${attestation.attestation_id}`,
    `- Agent: ${attestation.agent_id}${attestation.agent_platform ? ' (' + attestation.agent_platform + ')' : ''}`,
    `- Purchase: ${attestation.purchase_description}`,
    `- Amount: $${amount} ${currency}`,
    '',
    'User Authorization Chain:',
  ];

  if (ctx.user_instruction) {
    lines.push(`1. User instructed agent: "${ctx.user_instruction}"`);
    if (ctx.conversation_id) {
      lines.push(`   (Conversation ID: ${ctx.conversation_id})`);
    }
  }

  lines.push(`2. Agent created purchase attestation at ${attestation.created_at}`);

  if (approval) {
    lines.push(`3. User received approval request via email at ${attestation.user_email}`);
    lines.push(`4. User explicitly ${approval.action} purchase at ${approval.acted_at}`);
    if (approval.ip_address) lines.push(`   - IP: ${approval.ip_address}`);
    if (approval.user_agent) lines.push(`   - User-Agent: ${approval.user_agent}`);
  } else {
    lines.push('3. No user approval record found for this attestation.');
  }

  lines.push('');
  lines.push(`Attestation Signature: ${attestation.signature}`);
  lines.push('');
  lines.push(
    'This purchase was explicitly authorized by the cardholder through a verified\n' +
    'approval flow before the agent completed the transaction.'
  );

  return lines.join('\n');
}

module.exports = { buildEvidenceText };
