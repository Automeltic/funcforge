'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import type { RealtimeMetricEvent } from '@funcforge/shared';

interface RealtimeContextValue {
  socket: Socket | null;
  connected: boolean;
  latestMetric: RealtimeMetricEvent | null;
  latestDeployment: { deploymentId: string; status: string; functionId: string } | null;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  socket: null,
  connected: false,
  latestMetric: null,
  latestDeployment: null,
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [latestMetric, setLatestMetric] = useState<RealtimeMetricEvent | null>(null);
  const [latestDeployment, setLatestDeployment] = useState<{
    deploymentId: string;
    status: string;
    functionId: string;
  } | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000/realtime';
    const s = io(url, { transports: ['websocket'], autoConnect: true, reconnection: true });
    setSocket(s);

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('metric', (e: RealtimeMetricEvent) => setLatestMetric(e));
    s.on('deployment', (e: any) => setLatestDeployment(e));

    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <RealtimeContext.Provider value={{ socket, connected, latestMetric, latestDeployment }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtimeMetrics() {
  return useContext(RealtimeContext);
}