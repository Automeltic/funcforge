'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  type Connection,
  Handle,
  Position,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCreatePipeline, useUpdatePipeline, usePipeline } from '@/hooks/api';

const TRIGGERS = [
  { subtype: 'http', label: 'HTTP Trigger' },
  { subtype: 'cron', label: 'Cron Schedule' },
  { subtype: 'queue', label: 'Queue Message' },
  { subtype: 's3', label: 'S3 Event' },
];
const INTEGRATIONS = [
  { subtype: 'slack', label: 'Slack' },
  { subtype: 'twilio', label: 'Twilio' },
  { subtype: 'stripe', label: 'Stripe' },
  { subtype: 'webhook', label: 'Generic Webhook' },
];

const nodeTypes: Record<string, any> = {
  trigger: CustomNode,
  function: CustomNode,
  integration: CustomNode,
};

function CustomNode({ data, type }: { data: { label: string; subtype?: string }; type: string }) {
  const color =
    type === 'trigger' ? '#10b981' : type === 'function' ? '#3377ff' : '#f59e0b';
  return (
    <div
      style={{ borderColor: color }}
      className="px-3 py-2 rounded-md border-2 bg-white dark:bg-slate-900 text-xs font-medium min-w-[140px] text-center"
    >
      <Handle type="target" position={Position.Left} />
      <div className="text-[10px] uppercase text-slate-400">{type}</div>
      <div>{data.label}</div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

let idCounter = 1;
function nextId() {
  return `node_${idCounter++}_${Date.now()}`;
}

export default function PipelineBuilderPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const id = params.id;
  const { data: existing } = usePipeline(id || '');
  const create = useCreatePipeline();
  const update = useUpdatePipeline();

  const [name, setName] = useState('');
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setNodes(existing.graph.nodes as Node[]);
      setEdges(existing.graph.edges as Edge[]);
      setSavedId(existing.id);
    }
  }, [existing]);

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    setNodes((nds) => applyNodeChanges(changes, nds));
  }, []);
  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);
  const onConnect: OnConnect = useCallback((connection: Connection) => {
    setEdges((eds) => addEdge({ ...connection, id: `e_${Date.now()}` }, eds));
  }, []);

  function addNode(type: 'trigger' | 'function' | 'integration', subtype: string, label: string) {
    const newNode: Node = {
      id: nextId(),
      type,
      position: { x: 120 + Math.random() * 200, y: 80 + Math.random() * 200 },
      data: { label, subtype },
    };
    setNodes((n) => [...n, newNode]);
  }

  async function save() {
    setMessage('');
    if (!name.trim()) {
      setMessage('Pipeline name required');
      return;
    }
    try {
      if (savedId) {
        await update.mutateAsync({ id: savedId, name, graph: { nodes, edges } });
        setMessage('Pipeline updated');
      } else {
        const p = await create.mutateAsync({ name, graph: { nodes, edges } });
        setSavedId(p.id);
        setMessage('Pipeline created');
        router.push(`/pipelines/${p.id}`);
      }
    } catch (err: any) {
      setMessage(err?.response?.data?.message || 'Save failed');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Pipeline name"
          className="px-3 py-2 border rounded text-lg font-semibold flex-1 dark:bg-slate-900 dark:border-slate-700"
        />
        <button onClick={save} className="bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 text-sm">
          {savedId ? 'Update' : 'Save'}
        </button>
      </div>
      {message && <div className="text-sm bg-brand-50 text-brand-700 p-2 rounded">{message}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-lg p-4 border border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Triggers</h3>
            <div className="space-y-1">
              {TRIGGERS.map((t) => (
                <button
                  key={t.subtype}
                  onClick={() => addNode('trigger', t.subtype, t.label)}
                  className="w-full text-left text-xs px-2 py-1.5 rounded border border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Functions</h3>
            <button
              onClick={() => addNode('function', 'lambda', 'Function')}
              className="w-full text-left text-xs px-2 py-1.5 rounded border border-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/20"
            >
              Serverless Function
            </button>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Integrations</h3>
            <div className="space-y-1">
              {INTEGRATIONS.map((i) => (
                <button
                  key={i.subtype}
                  onClick={() => addNode('integration', i.subtype, i.label)}
                  className="w-full text-left text-xs px-2 py-1.5 rounded border border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                >
                  {i.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 h-[600px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={16} />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}