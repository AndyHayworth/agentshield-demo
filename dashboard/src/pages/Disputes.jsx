import { useEffect, useState } from 'react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

const API_KEY = 'demo_api_key_123';

const STATUS_OPTIONS = ['', 'needs_response', 'under_review', 'won', 'lost'];

function fmt(cents, currency) {
  return cents ? `$${(cents / 100).toFixed(2)} ${(currency || 'usd').toUpperCase()}` : '—';
}

export default function Disputes() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const qs = status ? `?status=${status}` : '';
    fetch(`/api/v1/dashboard/disputes${qs}`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    })
      .then((r) => r.json())
      .then((d) => setRows(d.disputes || []));
  }, [status]);

  const columns = [
    { key: 'stripe_dispute_id', label: 'Dispute ID' },
    { key: 'attestation_id', label: 'Attestation ID' },
    {
      key: 'amount_cents',
      label: 'Amount',
      render: (v, row) => fmt(v, row.currency),
    },
    {
      key: 'auto_defended',
      label: 'Auto-Defended',
      render: (v) => (
        <span className={`font-medium ${v ? 'text-green-700' : 'text-gray-400'}`}>
          {v ? '✅ Yes' : 'No'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Stripe Status',
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (v) => (v ? new Date(v).toLocaleString() : '—'),
    },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disputes</h1>
          <p className="text-sm text-gray-500">Stripe chargebacks and auto-defense results</p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s || 'All statuses'}
            </option>
          ))}
        </select>
      </div>
      <DataTable columns={columns} rows={rows} />
    </div>
  );
}
