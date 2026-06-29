'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateFunction } from '@/hooks/api';
import { RUNTIMES, CLOUD_PROVIDERS } from '@funcforge/shared';

export default function NewFunctionPage() {
  const router = useRouter();
  const create = useCreateFunction();
  const [name, setName] = useState('');
  const [runtime, setRuntime] = useState<string>(RUNTIMES[0]);
  const [cloudTarget, setCloudTarget] = useState<string>(CLOUD_PROVIDERS[0]);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const fn = await create.mutateAsync({
        name,
        runtime: runtime as any,
        cloudTarget: cloudTarget as any,
      });
      router.push(`/functions/${fn.id}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create function');
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">New function</h1>
      {error && <div className="mb-4 text-sm text-red-600 bg-red-50 p-2 rounded">{error}</div>}
      <form onSubmit={submit} className="space-y-4 bg-white dark:bg-slate-900 p-6 rounded-lg border border-slate-200 dark:border-slate-800">
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            placeholder="my-handler"
            className="w-full px-3 py-2 border rounded dark:bg-slate-800 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Runtime</label>
          <select
            value={runtime}
            onChange={(e) => setRuntime(e.target.value)}
            className="w-full px-3 py-2 border rounded dark:bg-slate-800 dark:border-slate-700"
          >
            {RUNTIMES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Cloud target</label>
          <select
            value={cloudTarget}
            onChange={(e) => setCloudTarget(e.target.value)}
            className="w-full px-3 py-2 border rounded dark:bg-slate-800 dark:border-slate-700"
          >
            {CLOUD_PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={create.isPending}
          className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 disabled:opacity-50"
        >
          {create.isPending ? 'Creating…' : 'Create function'}
        </button>
      </form>
    </div>
  );
}