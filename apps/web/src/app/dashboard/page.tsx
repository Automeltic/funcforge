'use client';

import { useFunctions, useDeployments } from '@/hooks/api';
import { useRealtimeMetrics } from '@/hooks/useRealtimeMetrics';
import Link from 'next/link';
import { MetricsChart } from '@/components/MetricsChart';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/hooks/api';

export default function DashboardPage() {
  const { data: functions, isLoading } = useFunctions();
  const { data: recentDeployments } = useDeploymentsAll();
  const { connected, latestMetric, latestDeployment } = useRealtimeMetrics();
  const qc = useQueryClient();
  const [liveMetrics, setLiveMetrics] = useState<Record<string, { invocations: number; errors: number }>>({});

  useEffect(() => {
    if (latestMetric) {
      setLiveMetrics((prev) => ({
        ...prev,
        [latestMetric.functionId]: {
          invocations: (prev[latestMetric.functionId]?.invocations || 0) + latestMetric.invocations,
          errors: (prev[latestMetric.functionId]?.errors || 0) + latestMetric.errors,
        },
      }));
    }
  }, [latestMetric]);

  useEffect(() => {
    if (latestDeployment) {
      qc.invalidateQueries({ queryKey: qk.deployments(latestDeployment.functionId) });
    }
  }, [latestDeployment, qc]);

  const totalInvocations = Object.values(liveMetrics).reduce((a, m) => a + m.invocations, 0);
  const totalErrors = Object.values(liveMetrics).reduce((a, m) => a + m.errors, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <span className={`text-xs px-2 py-1 rounded ${connected ? 'bg-green-100 text-green-700' : 'bg-slate-200'}`}>
          {connected ? '● Realtime connected' : '○ Disconnected'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label="Functions" value={functions?.length ?? 0} />
        <StatCard label="Live invocations" value={totalInvocations} />
        <StatCard label="Live errors" value={totalErrors} />
        <StatCard label="Recent deployments" value={recentDeployments?.length ?? 0} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Functions">
          {isLoading ? (
            <div className="text-slate-500">Loading…</div>
          ) : !functions?.length ? (
            <div className="text-slate-500">
              No functions yet. <Link href="/functions/new" className="text-brand-600">Create one</Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {functions.map((f) => (
                <li key={f.id} className="py-2 flex items-center justify-between">
                  <Link href={`/functions/${f.id}`} className="font-medium hover:text-brand-600">
                    {f.name}
                  </Link>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{f.cloudTarget}</span>
                    <span>{f.runtime}</span>
                    <span>{liveMetrics[f.id]?.invocations ?? 0} invocations</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Invocation stream">
          <div className="h-64">
            <MetricsChart
              data={Object.entries(liveMetrics).map(([fid, m], i) => ({
                name: `fn-${i + 1}`,
                invocations: m.invocations,
                errors: m.errors,
                fid,
              }))}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Recent deployments">
        {!recentDeployments?.length ? (
          <div className="text-slate-500">No deployments yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-2">Function</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentDeployments.slice(0, 10).map((d) => (
                <tr key={d.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-2">
                    <Link href={`/functions/${d.functionId}`} className="hover:text-brand-600">
                      {d.functionId.slice(0, 8)}…
                    </Link>
                  </td>
                  <td>{d.environment}</td>
                  <td>
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="text-slate-500">{new Date(d.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
      <div className="text-xs text-slate-500 uppercase">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
      <h2 className="text-sm font-semibold mb-3 text-slate-700 dark:text-slate-300">{title}</h2>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'succeeded'
      ? 'bg-green-100 text-green-700'
      : status === 'failed'
        ? 'bg-red-100 text-red-700'
        : status === 'rolled_back'
          ? 'bg-yellow-100 text-yellow-700'
          : 'bg-blue-100 text-blue-700';
  return <span className={`text-xs px-2 py-0.5 rounded ${color}`}>{status}</span>;
}

function useDeploymentsAll() {
  // Aggregates deployments across functions by reading from cache fallback
  const { data: functions } = useFunctions();
  const qc = useQueryClient();
  const [all, setAll] = useState<any[]>([]);

  useEffect(() => {
    if (!functions) return;
    const flat: any[] = [];
    for (const f of functions) {
      const cached = qc.getQueryData<any[]>(qk.deployments(f.id));
      if (cached) flat.push(...cached);
    }
    flat.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    setAll(flat);
  }, [functions, qc]);

  return { data: all };
}