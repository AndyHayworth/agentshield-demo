import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

const API_KEY = 'demo_api_key_123';

const STATUS_OPTIONS = ['', 'pending_approval', 'approved', 'denied', 'expired'];

function fmt(cents, currency) {
  return `$${(cents / 100).toFixed(2)} ${(currency || 'usd').toUpperCase()}`;
}

function fmtDate(ts) {
  return ts ? new Date(ts).toLocaleString() : '—';
}

export default function Attestations() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const qs = status ? `?status=${status}` : '';
    fetch(`/api/v1/dashboard/attestations${qs}`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    })
      .then((r) => r.json())
      .then((d) => setRows(d.attestations || []));
  }, [status]);

  const columns = [
    { key: 'attestation_id', label: 'ID' },
    { key: 'agent_id', label: 'Agent' },
    { key: 'user_email', label: 'User' },
    {
      key: 'amount_cents',
      label: 'Amount',
      render: (v, row) => fmt(v, row.currency),
    },
    {
      key: 'status',
      label: 'Status',
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (v) => fmtDate(v),
    },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attestations</h1>
          <p className="text-sm text-gray-500">All agent-initiated purchase attestations</p>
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
      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={(row) => navigate(`/dashboard/attestations/${row.attestation_id}`)}
      />
    </div>
  );
}
