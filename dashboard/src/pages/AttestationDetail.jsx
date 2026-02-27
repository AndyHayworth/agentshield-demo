import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';

const API_KEY = 'demo_api_key_123';

function Row({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 last:border-0 text-sm">
      <span className="text-gray-500 font-medium">{label}</span>
      <span className="text-gray-900 text-right max-w-xs break-all">{value ?? '—'}</span>
    </div>
  );
}

export default function AttestationDetail() {
  const { id } = useParams();
  const [att, setAtt] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`/api/v1/attestations/${id}`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    })
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setAtt(d)));
  }, [id]);

  if (error) return <div className="p-8 text-red-600">{error}</div>;
  if (!att) return <div className="p-8 text-gray-400">Loading...</div>;

  const amount = `$${(att.amount_cents / 100).toFixed(2)} ${(att.currency || 'usd').toUpperCase()}`;

  return (
    <div className="p-8 max-w-2xl">
      <Link to="/dashboard/attestations" className="text-sm text-indigo-600 hover:underline mb-4 block">
        ← Back to Attestations
      </Link>
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-xl font-bold text-gray-900">{att.attestation_id}</h1>
        <StatusBadge status={att.status} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Purchase Details</h2>
        <Row label="Description" value={att.purchase_description} />
        <Row label="Amount" value={amount} />
        <Row label="Merchant" value={att.merchant_name} />
        <Row label="Agent ID" value={att.agent_id} />
        <Row label="Agent Platform" value={att.agent_platform} />
        <Row label="User Email" value={att.user_email} />
        <Row label="Created" value={att.created_at ? new Date(att.created_at).toLocaleString() : null} />
        <Row label="Expires" value={att.expires_at ? new Date(att.expires_at).toLocaleString() : null} />
      </div>

      {att.approval && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Approval Record</h2>
          {Object.entries(att.approval).map(([k, v]) => (
            <Row key={k} label={k.replace(/_/g, ' ')} value={String(v)} />
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Approval URL</h2>
        <a
          href={`/api/v1/approve/${att.attestation_id}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-indigo-600 hover:underline break-all"
        >
          /api/v1/approve/{att.attestation_id}
        </a>
      </div>
    </div>
  );
}
