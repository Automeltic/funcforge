'use client';

import { useState } from 'react';
import { use } from 'react';
import { useFunction, useCreateVersion, useDeploy, useDeployments, useRollback, useMetrics, useInvokeFunction } from '@/hooks/api';
import { useRealtimeMetrics } from '@/hooks/useRealtimeMetrics';
import { CodeEditor } from '@/components/CodeEditor';
import { ConfigPanel } from '@/components/ConfigPanel';
import { DeploymentHistory } from '@/components/DeploymentHistory';
import { MetricsCharts } from '@/components/MetricsCharts';
import { ENVIRONMENTS, type FunctionConfig } from '@funcforge/shared';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/hooks/api';

const DEFAULT_CODE = `exports.handler = async (event) => {
  console.log('Hello from FuncForge', event);
  return {
    statusCode: 200,
    body: JSON.stringify({ message: 'ok' }),
  };
};`;

export default function FunctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: fn, isLoading } = useFunction(id);
  const { data: deployments } = useDeployments(id);
  const { data: metrics } = useMetrics(id, 24);
  const { latestMetric } = useRealtimeMetrics();
  const createVersion = useCreateVersion(id);
  const deploy = useDeploy(id);
  const rollback = useRollback(id);
  const invoke = useInvokeFunction(id);
  const qc = useQueryClient();

  const [code, setCode] = useState(DEFAULT_CODE);
  const [config, setConfig] = useState<FunctionConfig>({ memory: 128, timeout: 5, envVars: {}, concurrency: 1 });
  const [environment, setEnvironment] = useState<string>(ENVIRONMENTS[0]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [tab, setTab] = useState<'editor' | 'metrics' | 'deployments'>('editor');
  const [invokeResult, setInvokeResult] = useState<string>('');
  const [message, setMessage] = useState('');

  if (isLoading) return <div className="text-slate-500">Loading…</div>;
  if (!fn) return <div className="text-red-600">Function not found.</div>;

  const activeVersion = fn.versions.find((v) => v.id === fn.currentVersionId) || fn.versions[0];
  const versionIdToDeploy = selectedVersionId || activeVersion?.id || '';

  async function handleSaveVersion() {
    setMessage('');
    try {
      const v = await createVersion.mutateAsync({ code, config });
      setMessage(`Saved version ${v.versionTag}`);
      qc.invalidateQueries({ queryKey: qk.versions(id) });
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Failed to save version');
    }
  }

  async function handleDeploy() {
    setMessage('');
    if (!versionIdToDeploy) {
      setMessage('No version to deploy. Save a version first.');
      return;
    }
    try {
      const res = await deploy.mutateAsync({
        versionId: versionIdToDeploy,
        environment: environment as any,
        rollbackOnError: true,
      });
      setMessage(`Deployment ${res.deploymentId} queued (${res.status})`);
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Deployment failed');
    }
  }

  async function handleInvoke() {
    setMessage('');
    setInvokeResult('');
    try {
      const res = await invoke.mutateAsync({ hello: 'world' });
      setInvokeResult(`Status ${res.statusCode} · ${res.durationMs}ms · coldStart=${res.coldStart}\n${res.body}`);
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Invoke failed');
    }
  }

  async function handleRollback() {
    setMessage('');
    try {
      await rollback.mutateAsync();
      setMessage('Rolled back to previous version');
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Rollback failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{fn.name}</h1>
          <div className="text-sm text-slate-500 mt-1">
            {fn.runtime} · {fn.cloudTarget} · {fn.versions.length} version(s)
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleInvoke} className="px-3 py-1.5 text-sm rounded border hover:bg-slate-100 dark:hover:bg-slate-800">
            Test invoke
          </button>
          {fn.versions.length >= 2 && (
            <button onClick={handleRollback} className="px-3 py-1.5 text-sm rounded border hover:bg-slate-100 dark:hover:bg-slate-800">
              Rollback
            </button>
          )}
        </div>
      </div>

      {message && <div className="text-sm bg-brand-50 text-brand-700 p-2 rounded">{message}</div>}
      {invokeResult && (
        <pre className="text-xs bg-slate-900 text-slate-100 p-3 rounded overflow-auto whitespace-pre-wrap">{invokeResult}</pre>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {(['editor', 'metrics', 'deployments'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize border-b-2 ${
              tab === t ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-500'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
              <CodeEditor value={code} onChange={setCode} />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSaveVersion}
                disabled={createVersion.isPending}
                className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 disabled:opacity-50 text-sm"
              >
                {createVersion.isPending ? 'Saving…' : 'Save new version'}
              </button>
            </div>
          </div>
          <div className="space-y-4">
            <ConfigPanel config={config} onChange={setConfig} />
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold mb-2">Deploy</h3>
              <div className="space-y-3">
                <select
                  value={versionIdToDeploy}
                  onChange={(e) => setSelectedVersionId(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
                >
                  <option value="">Latest active version</option>
                  {fn.versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.versionTag} ({v.status})
                    </option>
                  ))}
                </select>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
                >
                  {ENVIRONMENTS.map((env) => (
                    <option key={env} value={env}>
                      {env}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleDeploy}
                  disabled={deploy.isPending}
                  className="w-full bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 disabled:opacity-50 text-sm"
                >
                  {deploy.isPending ? 'Deploying…' : 'Deploy'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'metrics' && (
        <div className="space-y-4">
          {latestMetric?.functionId === id && (
            <div className="text-xs text-green-600">● Live: {latestMetric.invocations} invocations in last poll</div>
          )}
          <MetricsCharts metrics={metrics} />
        </div>
      )}

      {tab === 'deployments' && <DeploymentHistory deployments={deployments || []} />}
    </div>
  );
}