'use client';

import { useState } from 'react';
import { useCredentials, useUpsertCredential, useDeleteCredential } from '@/hooks/api';
import { CLOUD_PROVIDERS, type CloudProvider } from '@funcforge/shared';

const FIELDS: Record<CloudProvider, { key: string; label: string; type?: string }[]> = {
  aws: [
    { key: 'accessKeyId', label: 'Access Key ID' },
    { key: 'secretAccessKey', label: 'Secret Access Key', type: 'password' },
    { key: 'region', label: 'Region' },
  ],
  azure: [
    { key: 'tenantId', label: 'Tenant ID' },
    { key: 'clientId', label: 'Client ID' },
    { key: 'clientSecret', label: 'Client Secret', type: 'password' },
    { key: 'subscriptionId', label: 'Subscription ID' },
  ],
  gcp: [
    { key: 'projectId', label: 'Project ID' },
    { key: 'serviceAccountJson', label: 'Service Account JSON', type: 'password' },
  ],
};

export default function CredentialsPage() {
  const { data: creds, isLoading } = useCredentials();
  const upsert = useUpsertCredential();
  const del = useDeleteCredential();
  const [provider, setProvider] = useState<CloudProvider>('aws');
  const [payload, setPayload] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    const filtered: Record<string, unknown> = {};
    for (const f of FIELDS[provider]) {
      const v = payload[f.key];
      if (!v || !v.trim()) {
        setMessage(`Missing field: ${f.label}`);
        return;
      }
      filtered[f.key] = v;
    }
    upsert.mutate(
      { provider, payload: filtered },
      {
        onSuccess: () => {
          setMessage(`${provider} credentials saved`);
          setPayload({});
        },
        onError: (err: any) => setMessage(err?.response?.data?.message || 'Failed to save'),
      },
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Cloud Credentials</h1>

      <div className="bg-white dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold mb-4">Configured providers</h2>
        {isLoading ? (
          <div className="text-slate-500">Loading…</div>
        ) : !creds?.length ? (
          <div className="text-slate-500">No credentials configured yet.</div>
        ) : (
          <div className="space-y-2">
            {creds.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded">
                <div>
                  <span className="font-medium uppercase">{c.provider}</span>
                  <span className="text-xs text-slate-500 ml-2">added {new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
                <button
                  onClick={() => del.mutate(c.id)}
                  className="text-xs text-red-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold mb-4">Add / update credentials</h2>
        {message && <div className="mb-4 text-sm bg-brand-50 text-brand-700 p-2 rounded">{message}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Provider</label>
            <select
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value as CloudProvider);
                setPayload({});
              }}
              className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
            >
              {CLOUD_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          {FIELDS[provider].map((f) => (
            <div key={f.key}>
              <label className="block text-xs text-slate-500 mb-1">{f.label}</label>
              <input
                type={f.type || 'text'}
                value={payload[f.key] || ''}
                onChange={(e) => setPayload({ ...payload, [f.key]: e.target.value })}
                className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
              />
            </div>
          ))}
          <button
            type="submit"
            disabled={upsert.isPending}
            className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 disabled:opacity-50 text-sm"
          >
            {upsert.isPending ? 'Saving…' : 'Save credentials'}
          </button>
        </form>
      </div>
    </div>
  );
}