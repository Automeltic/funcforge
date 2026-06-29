'use client';

import { useCostSummary, useFunctions } from '@/hooks/api';
import { BarMetrics } from '@/components/MetricsChart';

export default function CostPage() {
  const { data: costs, isLoading } = useCostSummary();
  const { data: functions } = useFunctions();

  const fnName = (id: string) => functions?.find((f) => f.id === id)?.name || id.slice(0, 8);

  const chartData = (costs || []).map((c) => ({
    name: fnName(c.functionId),
    cost: Number(c.estimatedCostUsd.toFixed(6)),
    invocations: c.totalInvocations,
  }));

  const totalCost = (costs || []).reduce((a, c) => a + c.estimatedCostUsd, 0);
  const totalInvocations = (costs || []).reduce((a, c) => a + c.totalInvocations, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Cost Analytics</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 uppercase">Total estimated spend</div>
          <div className="text-3xl font-bold mt-1">${totalCost.toFixed(6)}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg p-6 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 uppercase">Total invocations</div>
          <div className="text-3xl font-bold mt-1">{totalInvocations}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold mb-2">Cost by function</h2>
        {isLoading || !chartData.length ? (
          <div className="text-slate-500 h-64 flex items-center justify-center">No cost data yet</div>
        ) : (
          <div className="h-72">
            <BarMetrics data={chartData} dataKey="cost" color="#3377ff" label="cost (USD)" />
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 bg-slate-50 dark:bg-slate-800">
            <tr>
              <th className="px-4 py-2">Function</th>
              <th>Invocations</th>
              <th>Estimated cost (USD)</th>
            </tr>
          </thead>
          <tbody>
            {(costs || []).map((c) => (
              <tr key={c.functionId} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3">{fnName(c.functionId)}</td>
                <td>{c.totalInvocations}</td>
                <td>${c.estimatedCostUsd.toFixed(6)}</td>
              </tr>
            ))}
            {!costs?.length && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-slate-500">
                  No data yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}