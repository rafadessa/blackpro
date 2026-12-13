import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JoseProvider, useJose } from '@/components/jose-provider';
import { saveJoseSession, JOSE_TOKEN_KEY, JOSE_USER_KEY } from '@/lib/jose-session';

const authMocks = vi.hoisted(() => ({ invalidate: vi.fn(), listener: undefined as ((event: string) => void) | undefined }));
vi.mock('@tanstack/react-router', () => ({ useRouter: () => ({ invalidate: authMocks.invalidate }) }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => vi.fn() }));
vi.mock('@/lib/jose-account.functions', () => ({ getJoseAccount: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: {
    getUser: vi.fn(async () => ({ data: { user: null } })),
    onAuthStateChange: vi.fn((listener: (event: string) => void) => { authMocks.listener = listener; return { data: { subscription: { unsubscribe: vi.fn() } } }; }),
  } },
}));

afterEach(() => { cleanup(); localStorage.clear(); });

describe('José without demo mode', () => {
  it('never provides demo clients or conversations to a signed-out visitor', async () => {
    let state: ReturnType<typeof useJose> | undefined;
    function Probe() { state = useJose(); return null; }
    render(<QueryClientProvider client={new QueryClient()}><JoseProvider><Probe/></JoseProvider></QueryClientProvider>);
    await waitFor(() => expect(state?.loading).toBe(false));
    expect(state?.demo).toBe(false);
    expect(state?.clients).toEqual([]);
    expect(state?.conversations).toEqual([]);
  });
  it('does not invalidate hydration for an initially missing session', async () => {
    authMocks.invalidate.mockClear();
    let loaded = false;
    function Probe() { loaded = !useJose().loading; return null; }
    render(<QueryClientProvider client={new QueryClient()}><JoseProvider><Probe/></JoseProvider></QueryClientProvider>);
    await waitFor(() => expect(loaded).toBe(true));
    authMocks.listener?.('SIGNED_OUT');
    expect(authMocks.invalidate).not.toHaveBeenCalled();
  });
  it('restores the backend user and token without requiring any Cloud session', async () => {
    const session = { token: 'external-jwt', user: { id: '42', name: 'Revenda externa', email: 'revenda@example.test', wallet_balance: 34.88, natv_credits: 150, has_natv_key: true, watch_hub_code: 'hub-42', has_maxplayer_token: true, has_mp_token: false, is_vip: true } };
    saveJoseSession(session);
    let state: ReturnType<typeof useJose> | undefined;
    function Probe() { state = useJose(); return null; }
    render(<QueryClientProvider client={new QueryClient()}><JoseProvider><Probe/></JoseProvider></QueryClientProvider>);
    await waitFor(() => expect(state?.user).toEqual(session.user));
    expect(state?.token).toBe('external-jwt');
    expect(state?.account?.natv_credits).toBe(150);
    expect(state?.account?.wallet_balance).toBe(34.88);
    expect(state?.clients).toEqual([]);
    expect(state?.conversations).toEqual([]);
    expect(state?.loading).toBe(false);
  });
  it('persists login immediately and removes both user and token on logout', async () => {
    const session = { token: 'external-jwt', user: { id: '42', name: 'Revenda externa', wallet_balance: 34.88, natv_credits: 150, is_vip: false } };
    let state: ReturnType<typeof useJose> | undefined;
    function Probe() {
      state = useJose();
      return <><button onClick={() => state?.login(session)}>Login</button><button onClick={() => state?.logout()}>Logout</button></>;
    }
    const { getByText } = render(<QueryClientProvider client={new QueryClient()}><JoseProvider><Probe/></JoseProvider></QueryClientProvider>);
    await waitFor(() => expect(state?.loading).toBe(false));
    fireEvent.click(getByText('Login'));
    await waitFor(() => expect(state?.user?.id).toBe('42'));
    expect(localStorage.getItem(JOSE_TOKEN_KEY)).toBe('external-jwt');
    expect(JSON.parse(localStorage.getItem(JOSE_USER_KEY) ?? '{}')).toEqual(session.user);
    fireEvent.click(getByText('Logout'));
    await waitFor(() => expect(state?.user).toBeNull());
    expect(state?.token).toBeNull();
    expect(localStorage.getItem(JOSE_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(JOSE_USER_KEY)).toBeNull();
  });
  it('persists confirmed integration flags in user state without storing provider credentials', async () => {
    const session = { token: 'external-jwt', user: { id: '42', name: 'Revenda', wallet_balance: 34.88, natv_credits: 150, is_vip: false, has_natv_key: false, has_maxplayer_token: false, has_mp_token: false, watch_hub_code: null } };
    saveJoseSession(session);
    let state: ReturnType<typeof useJose> | undefined;
    function Probe() { state = useJose(); return <button onClick={() => state?.updateUser({ has_natv_key: true, has_maxplayer_token: true, has_mp_token: true, watch_hub_code: 'hub-42' })}>Update</button>; }
    const { getByText } = render(<QueryClientProvider client={new QueryClient()}><JoseProvider><Probe/></JoseProvider></QueryClientProvider>);
    await waitFor(() => expect(state?.user?.id).toBe('42'));
    fireEvent.click(getByText('Update'));
    await waitFor(() => expect(state?.user?.has_mp_token).toBe(true));
    expect(state?.user).toMatchObject({ has_natv_key: true, has_maxplayer_token: true, has_mp_token: true, watch_hub_code: 'hub-42' });
    expect(JSON.parse(localStorage.getItem(JOSE_USER_KEY) ?? '{}')).toEqual(state?.user);
    expect(localStorage.getItem(JOSE_TOKEN_KEY)).toBe('external-jwt');
    expect(state?.account?.wallet_balance).toBe(34.88);
    expect(state?.user).not.toHaveProperty('mp_access_token');
    expect(state?.user).not.toHaveProperty('maxplayer_token');
    expect(state?.user).not.toHaveProperty('natv_api_key');
  });
});