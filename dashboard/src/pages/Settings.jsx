import { useEffect, useState } from 'react';

const API_KEY = 'demo_api_key_123';

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <code className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 font-mono truncate">
          {value}
        </code>
        <button
          onClick={copy}
          className="px-3 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors min-w-[60px]"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

export default function Settings() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    fetch('/api/v1/dashboard/settings', {
      headers: { Authorization: `Bearer ${API_KEY}` },
    })
      .then((r) => r.json())
      .then(setSettings);
  }, []);

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Settings</h1>
      <p className="text-sm text-gray-500 mb-6">Merchant configuration and integration details</p>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">API Credentials</h2>
        {settings ? (
          <>
            <CopyField label="API Key" value={settings.api_key} />
            <CopyField label="Merchant ID" value={settings.merchant_id} />
          </>
        ) : (
          <p className="text-sm text-gray-400">Loading...</p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Stripe Webhook</h2>
        <p className="text-sm text-gray-500 mb-3">
          Add this URL as a webhook endpoint in your Stripe dashboard. Subscribe to{' '}
          <code className="bg-gray-100 px-1 rounded">charge.dispute.created</code>.
        </p>
        {settings && <CopyField label="Webhook URL" value={settings.webhook_url} />}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <strong>MVP Note:</strong> This dashboard has no authentication. In production, add proper merchant auth before deploying.
      </div>
    </div>
  );
}
