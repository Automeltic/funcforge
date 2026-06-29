'use client';

import { useState } from 'react';
import type { FunctionConfig } from '@funcforge/shared';

export function ConfigPanel({
  config,
  onChange,
}: {
  config: FunctionConfig;
  onChange: (c: FunctionConfig) => void;
}) {
  const [envKey, setEnvKey] = useState('');
  const [envVal, setEnvVal] = useState('');

  function setField<K extends keyof FunctionConfig>(key: K, value: FunctionConfig[K]) {
    onChange({ ...config, [key]: value });
  }

  function addEnv() {
    if (!envKey) return;
    onChange({ ...config, envVars: { ...config.envVars, [envKey]: envVal } });
    setEnvKey('');
    setEnvVal('');
  }

  function removeEnv(key: string) {
    const next = { ...config.envVars };
    delete next[key];
    onChange({ ...config, envVars: next });
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800">
      <h3 className="text-sm font-semibold mb-3">Configuration</h3>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Memory (MB)</label>
          <input
            type="number"
            value={config.memory}
            onChange={(e) => setField('memory', Number(e.target.value))}
            className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Timeout (s)</label>
          <input
            type="number"
            value={config.timeout}
            onChange={(e) => setField('timeout', Number(e.target.value))}
            className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Concurrency</label>
          <input
            type="number"
            value={config.concurrency ?? 1}
            onChange={(e) => setField('concurrency', Number(e.target.value))}
            className="w-full px-3 py-2 border rounded text-sm dark:bg-slate-800 dark:border-slate-700"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Environment variables</label>
          <div className="flex gap-2 mb-2">
            <input
              placeholder="KEY"
              value={envKey}
              onChange={(e) => setEnvKey(e.target.value)}
              className="flex-1 px-2 py-1 border rounded text-xs dark:bg-slate-800 dark:border-slate-700"
            />
            <input
              placeholder="value"
              value={envVal}
              onChange={(e) => setEnvVal(e.target.value)}
              className="flex-1 px-2 py-1 border rounded text-xs dark:bg-slate-800 dark:border-slate-700"
            />
            <button onClick={addEnv} className="text-xs px-2 py-1 bg-brand-600 text-white rounded">
              +
            </button>
          </div>
          <div className="space-y-1">
            {Object.entries(config.envVars).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded">
                <span>
                  <strong>{k}</strong>: {v}
                </span>
                <button onClick={() => removeEnv(k)} className="text-red-500">
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}