'use client';

import Link from 'next/link';
import { useFunctions, useDeleteFunction } from '@/hooks/api';

export default function FunctionsPage() {
  const { data: functions, isLoading } = useFunctions();
  const del = useDeleteFunction();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Functions</h1>
        <Link href="/functions/new" className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 text-sm">
          + New function
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-slate-500">Loading…</div>
        ) : !functions?.length ? (
          <div className="p-6 text-slate-500">
            No functions yet. <Link href="/functions/new" className="text-brand-600">Create your first function</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500 bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th>Runtime</th>
                <th>Cloud</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {functions.map((f) => (
                <tr key={f.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3">
                    <Link href={`/functions/${f.id}`} className="font-medium hover:text-brand-600">
                      {f.name}
                    </Link>
                  </td>
                  <td>{f.runtime}</td>
                  <td>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">{f.cloudTarget}</span>
                  </td>
                  <td className="text-slate-500">{new Date(f.createdAt).toLocaleDateString()}</td>
                  <td className="text-right pr-4">
                    <button
                      onClick={() => {
                        if (confirm(`Delete ${f.name}?`)) del.mutate(f.id);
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