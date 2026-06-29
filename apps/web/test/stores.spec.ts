import { useUiStore } from '@/stores/ui-store';
import { useAuthStore } from '@/stores/auth-store';

describe('UI store', () => {
  beforeEach(() => {
    useUiStore.setState({ theme: 'light', sidebarOpen: true });
  });

  it('toggles theme', () => {
    expect(useUiStore.getState().theme).toBe('light');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe('dark');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe('light');
  });

  it('toggles sidebar', () => {
    expect(useUiStore.getState().sidebarOpen).toBe(true);
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});

describe('Auth store', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null });
  });

  it('sets auth and logs out', () => {
    useAuthStore.getState().setAuth('tok', { id: 'u1', email: 'a@b.c', orgId: 'o1', role: 'owner' });
    expect(useAuthStore.getState().token).toBe('tok');
    expect(useAuthStore.getState().user?.email).toBe('a@b.c');
    useAuthStore.getState().logout();
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });
});