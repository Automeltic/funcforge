'use client';

import type { MetricsResponse } from '@funcforge/shared';
import { TimeSeriesChart } from './MetricsChart';

export function MetricsCharts({ metrics }: { metrics?: MetricsResponse }) {
  if (!metrics || !metrics.data) {
    return <div className="text-slate-500">No metrics available. Deploy and invoke your function to collect data.</div>;
  }
  const { data, window } = metrics;
  const hasData =
    data.invocations.length || data.errors.length || data.coldStarts.length || data.durations.length;
  if (!hasData) {
    return <div className="text-slate-500">No metrics collected in the last {window}.</div>;
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <ChartCard title="Invocations" color="#3377ff">
        <TimeSeriesChart data={data.invocations} dataKey="value" color="#3377ff" label="invocations" />
      </ChartCard>
      <ChartCard title="Errors" color="#ef4444">
        <TimeSeriesChart data={data.errors} dataKey="value" color="#ef4444" label="errors" />
      </ChartCard>
      <ChartCard title="Cold starts" color="#f59e0b">
        <TimeSeriesChart data={data.coldStarts} dataKey="value" color="#f59e0b" label="cold starts" />
      </ChartCard>
      <ChartCard title="Avg duration (ms)" color="#10b981">
        <TimeSeriesChart data={data.durations} dataKey="value" color="#10b981" label="duration ms" />
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
      <h3 className="text-sm font-semibold mb-2" style={{ color }}>
        {title}
      </h3>
      <div className="h-48">{children}</div>
    </div>
  );
}