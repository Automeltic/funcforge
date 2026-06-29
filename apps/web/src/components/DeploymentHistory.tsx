'use client';

import type { DeploymentDTO } from '@funcforge/shared';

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

export function DeploymentHistory({ deployments }: { deployments: DeploymentDTO[] }) {
  if (!deployments.length) {
    return <div className="text-slate-500">No deployments yet.</div>;
  }
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="text-left text-slate-500 bg-slate-50 dark:bg-slate-800">
          <tr>
            <th className="px-4 py-2">Environment</th>
            <th>Status</th>
            <th>Cloud ID</th>
            <th>Rollback on error</th>
            <th>Created</th>
            <th>Completed</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {deployments.map((d) => (
            <tr key={d.id} className="border-t border-slate-100 dark:border-slate-800">
              <td className="px-4 py-3">{d.environment}</td>
              <td>
                <StatusBadge status={d.status} />
              </td>
              <td className="text-xs text-slate-500 font-mono">{d.cloudDeploymentId || '—'}</td>
              <td>{d.rollbackOnError ? 'yes' : 'no'}</td>
              <td className="text-slate-500 text-xs">{new Date(d.createdAt).toLocaleString()}</td>
              <td className="text-slate-500 text-xs">
                {d.completedAt ? new Date(d.completedAt).toLocaleString() : '—'}
              </td>
              <td className="text-xs text-red-500">{d.errorMessage || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}