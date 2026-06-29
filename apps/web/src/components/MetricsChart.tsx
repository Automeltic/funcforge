'use client';

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface ChartData {
  name: string;
  invocations?: number;
  errors?: number;
  coldStarts?: number;
  durations?: number;
  fid?: string;
}

export function MetricsChart({ data }: { data: ChartData[] }) {
  if (!data.length) {
    return <div className="text-slate-400 text-sm h-full flex items-center justify-center">No data yet</div>;
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <defs>
          <linearGradient id="inv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3377ff" stopOpacity={0.6} />
            <stop offset="95%" stopColor="#3377ff" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="err" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Legend />
        <Area type="monotone" dataKey="invocations" stroke="#3377ff" fill="url(#inv)" />
        <Area type="monotone" dataKey="errors" stroke="#ef4444" fill="url(#err)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TimeSeriesChart({
  data,
  dataKey,
  color,
  label,
}: {
  data: { timestamp: string; value: number }[];
  dataKey: string;
  color: string;
  label: string;
}) {
  const formatted = data.map((d) => ({ ...d, time: new Date(d.timestamp).toLocaleTimeString() }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={formatted}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="time" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip />
        <Line type="monotone" dataKey="value" stroke={color} name={label} dot={false} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BarMetrics({ data, dataKey, color, label }: { data: any[]; dataKey: string; color: string; label: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip />
        <Bar dataKey={dataKey} fill={color} name={label} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}