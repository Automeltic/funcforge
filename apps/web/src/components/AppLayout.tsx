'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useUiStore } from '@/stores/ui-store';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/functions', label: 'Functions' },
  { href: '/pipelines', label: 'Pipelines' },
  { href: '/credentials', label: 'Credentials' },
  { href: '/cost', label: 'Cost' },
  { href: '/insights', label: 'Insights' },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const onLoginPages = pathname === '/login' || pathname === '/signup';
  if (onLoginPages) {
    return <main className="min-h-screen flex items-center justify-center">{children}</main>;
  }

  if (!token) {
    if (typeof window !== 'undefined') router.push('/login');
    return null;
  }

  return (
    <div className="min-h-screen flex">
      <aside
        className={cn(
          'flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all',
          sidebarOpen ? 'w-60' : 'w-16',
        )}
      >
        <div className="h-14 flex items-center justify-between px-3 border-b border-slate-200 dark:border-slate-800">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-brand-600">
            <span className="text-lg">⚡</span>
            {sidebarOpen && <span>FuncForge</span>}
          </Link>
        </div>
        <nav className="flex-1 py-2 space-y-1 px-2">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium',
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
              >
                <span className="w-5 text-center">•</span>
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            onClick={toggleSidebar}
            className="w-full text-xs px-3 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {sidebarOpen ? '« Collapse' : '»'}
          </button>
          <button
            onClick={toggleTheme}
            className="w-full text-xs px-3 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-6">
          <div className="text-sm text-slate-500">
            Welcome, <span className="font-medium text-slate-800 dark:text-slate-200">{user?.email}</span>
          </div>
          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="text-sm text-slate-500 hover:text-red-600"
          >
            Sign out
          </button>
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}