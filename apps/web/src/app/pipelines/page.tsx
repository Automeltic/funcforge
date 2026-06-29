'use client';

import Link from 'next/link';
import { usePipelines, useDeletePipeline } from '@/hooks/api';

export default function PipelinesPage() {
  const { data: pipelines, isLoading } = usePipelines();
  const del = useDeletePipeline();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pipelines</h1>
        <Link href="/pipelines/new" className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 text-sm">
          + New pipeline
        </Link>
      </div>
      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-slate-500">Loading…</div>
        ) : !pipelines?.length ? (
          <div className="p-6 text-slate-500">
            No pipelines yet. <Link href="/pipelines/new" className="text-brand-600">Build one</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500 bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th>Nodes</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pipelines.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3">
                    <Link href={`/pipelines/${p.id}`} className="font-medium hover:text-brand-600">
                      {p.name}
                    </Link>
                  </td>
                  <td className="text-slate-500">{p.graph.nodes.length} nodes · {p.graph.edges.length} edges</td>
                  <td className="text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td className="text-right pr-4">
                    <button
                      onClick={() => {
                        if (confirm(`Delete ${p.name}?`)) del.mutate(p.id);
                      }}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}