import { useEffect, useState } from 'react';
import StatCard from '../components/StatCard';

const API_KEY = 'demo_api_key_123';

export default function Home() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/v1/dashboard/stats', {
      headers: { Authorization: `Bearer ${API_KEY}` },
    })
      .then((r) => r.json())
      .then(setStats)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h1>
      <p className="text-sm text-gray-500 mb-6">AgentShield — agent purchase attestation overview</p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          Could not load stats: {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Attestations (24h)"
          value={stats ? stats.attestations_24h : '—'}
          sub="agent-initiated purchases"
          color="indigo"
        />
        <StatCard
          label="Approval Rate"
          value={stats ? `${stats.approval_rate}%` : '—'}
          sub="users who approved"
          color="green"
        />
        <StatCard
          label="Active Disputes"
          value={stats ? stats.active_disputes : '—'}
          sub="needs response"
          color="yellow"
        />
        <StatCard
          label="Auto-Defended"
          value={stats ? stats.auto_defended : '—'}
          sub="disputes handled automatically"
          color="green"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Quick Start</h2>
        <ol className="space-y-2 text-sm text-gray-600 list-decimal list-inside">
          <li>Create an attestation via <code className="bg-gray-100 px-1 rounded">POST /api/v1/attestations</code></li>
          <li>Share the returned <code className="bg-gray-100 px-1 rounded">approval_url</code> with the user</li>
          <li>User approves/denies on the approval page</li>
          <li>Agent polls <code className="bg-gray-100 px-1 rounded">GET /api/v1/attestations/:id</code> for status</li>
          <li>Create payment via <code className="bg-gray-100 px-1 rounded">POST /api/v1/payment-intents</code></li>
          <li>Disputes are auto-defended when <code className="bg-gray-100 px-1 rounded">charge.dispute.created</code> fires</li>
        </ol>
      </div>
    </div>
  );
}
