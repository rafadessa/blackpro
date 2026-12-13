import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountFromPanel, natvLoginInput, requestNatvLogin, walletCaption } from '@/lib/natv-auth';
import { readNatvPanel } from '@/lib/natv-panel.server';

const reseller = { id: 123421, username: 'revenda-real', credits: 150, status: 1, active_user_count: 20, user_count: 25 };
afterEach(() => vi.unstubAllGlobals());
describe('NATV account rules', () => {
  it('uses NATV name and credits but José wallet money', () => {
    expect(accountFromPanel('d32d96ca-2918-4d87-b38e-d1d5583e11fc', reseller, 3488)).toEqual({ id: 'd32d96ca-2918-4d87-b38e-d1d5583e11fc', name: 'revenda-real', natv_credits: 150, wallet_balance: 34.88, is_vip: false });
  });
  it('replaces money with VIP Ilimitado only for a confirmed VIP', () => {
    const vip = accountFromPanel('d32d96ca-2918-4d87-b38e-d1d5583e11fc', { ...reseller, is_vip: true }, 3488);
    expect(walletCaption(vip)).toBe('VIP Ilimitado');
    expect(walletCaption({ ...vip, is_vip: false })).toContain('34,88');
  });
  it('rejects browser-supplied identity and VIP privileges', () => {
    expect(natvLoginInput.safeParse({ natv_api_key: 'example-key', user_id: 'another-user', is_vip: true }).success).toBe(false);
  });
  it('posts only the NATV API key directly to the full José backend URL', async () => {
    const fetchMock = vi.fn(async () => Response.json({ token: 'test-jwt', refresh_token: 'test-refresh', user: accountFromPanel('d32d96ca-2918-4d87-b38e-d1d5583e11fc', reseller, 3488) }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await requestNatvLogin('  example-key  ');
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('https://bot-streaming-jose-api.celuyv.easypanel.host/api/auth/natv-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"natv_api_key":"example-key"}' });
    expect(result.user.natv_credits).toBe(150);
  });
  it('accepts a login response without refresh_token', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ token: 'test-jwt', user: accountFromPanel('d32d96ca-2918-4d87-b38e-d1d5583e11fc', reseller, 3488) })));
    const result = await requestNatvLogin('example-key');
    expect(result.token).toBe('test-jwt');
    expect(result).not.toHaveProperty('refresh_token');
  });
  it('accepts the exact external backend user including a non-Cloud ID and integration flags', async () => {
    const user = { id: 42, name: 'Revenda externa', email: 'revenda@example.test', wallet_balance: '34.88', natv_credits: '150', has_natv_key: true, watch_hub_code: 'hub-42', has_maxplayer_token: true, has_mp_token: false, is_vip: true };
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ token: 'external-jwt', user })));
    const result = await requestNatvLogin('example-key');
    expect(result).toEqual({ token: 'external-jwt', user: { ...user, id: '42', wallet_balance: 34.88, natv_credits: 150 } });
  });
  it.each([{ user: {} }, { token: 'external-jwt' }, { token: '', user: {} }])('rejects missing token or user', async body => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)));
    await expect(requestNatvLogin('example-key')).rejects.toThrow();
  });
  it('coerces string wallet_balance and natv_credits to numbers', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ token: 'test-jwt', refresh_token: 'test-refresh', user: { id: 'd32d96ca-2918-4d87-b38e-d1d5583e11fc', name: 'revenda-real', natv_credits: '150', wallet_balance: '34.88', is_vip: false } })));
    const result = await requestNatvLogin('example-key');
    expect(result.user.natv_credits).toBe(150);
    expect(result.user.wallet_balance).toBe(34.88);
  });
  it('never accepts an HTML sign-in fallback as a session', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Sign in</html>', { headers: { 'content-type': 'text/html' } })));
    await expect(requestNatvLogin('example-key')).rejects.toThrow('<html>Sign in</html>');
  });
  it('shows the exact raw body for invalid JSON even with a JSON content type', async () => {
    const raw = '{"error": "resposta incompleta"';
    vi.stubGlobal('fetch', vi.fn(async () => new Response(raw, { status: 502, headers: { 'content-type': 'application/json' } })));
    await expect(requestNatvLogin('example-key')).rejects.toThrow(raw);
  });
  it('accepts valid JSON regardless of the content type declaration', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":"Erro real do backend"}', { status: 400, headers: { 'content-type': 'text/plain' } })));
    await expect(requestNatvLogin('example-key')).rejects.toThrow('Erro real do backend');
  });
  it('preserves the exact backend error without retrying another endpoint', async () => {
    const fetchMock = vi.fn(async () => Response.json({ error: 'Revendedor não autorizado pelo José.' }, { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(requestNatvLogin('example-key')).rejects.toThrow('Revendedor não autorizado pelo José.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('preserves the original network error', async () => {
    const networkError = new TypeError('Failed to fetch');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(networkError));
    await expect(requestNatvLogin('example-key')).rejects.toBe(networkError);
  });
  it('rejects blocked NATV resellers before issuing a session', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ...reseller, status: 0 })));
    await expect(readNatvPanel('example-key')).rejects.toThrow('bloqueada');
  });
  it('rejects unauthorized NATV keys', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({}, { status: 401 })));
    await expect(readNatvPanel('example-key')).rejects.toThrow('Chave NATV inválida');
  });
});