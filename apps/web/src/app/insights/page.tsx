'use client';

import { useColdStartInsights, useFunctions } from '@/hooks/api';

export default function InsightsPage() {
  const { data: insights, isLoading } = useColdStartInsights();
  const { data: functions } = useFunctions();
  const fnName = (id: string) => functions?.find((f) => f.id === id)?.name || id.slice(0, 8);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Cold Start Insights</h1>
      <p className="text-sm text-slate-500">
        Cold starts happen when a serverless function has no warm instance ready to serve a request.
        FuncForge analyzes your invocation data and recommends optimizations per function.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="text-slate-500">Loading…</div>
        ) : !insights?.length ? (
          <div className="text-slate-500">No insights yet. Deploy and invoke functions to collect cold-start data.</div>
        ) : (
          insights.map((i) => (
            <div
              key={i.functionId}
              className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800"
            >
              <h3 className="font-semibold mb-2">{fnName(i.functionId)}</h3>
              <div className="grid grid-cols-3 gap-2 text-center mb-3">
                <div className="bg-slate-50 dark:bg-slate-800 rounded p-2">
                  <div className="text-xs text-slate-500">Cold start rate</div>
                  <div className="text-lg font-bold">{(i.coldStartRate * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 rounded p-2">
                  <div className="text-xs text-slate-500">Cold starts</div>
                  <div className="text-lg font-bold">{i.coldStarts}</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 rounded p-2">
                  <div className="text-xs text-slate-500">Invocations</div>
                  <div className="text-lg font-bold">{i.totalInvocations}</div>
                </div>
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-300 bg-brand-50 dark:bg-brand-900/20 p-2 rounded">
                {i.recommendation}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}