'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect, ReactNode } from 'react';
import { SocketProvider } from '@/hooks/useRealtimeMetrics';
import { useUiStore } from '@/stores/ui-store';

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme, toggleTheme]);

  return (
    <QueryClientProvider client={qc}>
      <SocketProvider>{children}</SocketProvider>
    </QueryClientProvider>
  );
}