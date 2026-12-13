import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resellerMercadoPagoRequest } from '@/lib/reseller-mercadopago';
import { handleResellerMercadoPagoRequest } from '@/lib/reseller-mercadopago.server';

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), upsert: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(), encrypt: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock('@/lib/reseller-mercadopago-crypto.server', () => ({ encryptResellerMercadoPagoToken: mocks.encrypt }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: () => ({ upsert: mocks.upsert, select: () => ({ eq: mocks.eq }) }) } }));

describe('Reseller Mercado Pago configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('SUPABASE_URL', 'https://example.test');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-public-key');
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'verified-user' } }, error: null });
    mocks.upsert.mockResolvedValue({ error: null });
    mocks.encrypt.mockReturnValue('encrypted-test-value');
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });
    mocks.maybeSingle.mockResolvedValue({ data: { user_id: 'verified-user' }, error: null });
  });
  function request(body: unknown, authenticated = true) {
    return new Request('http://localhost/api/reseller/mercadopago', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: 'Bearer account-token' } : {}) }, body: JSON.stringify(body) });
  }
  it('sends the exact JSON with the account bearer token', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ connected: true }));
    await resellerMercadoPagoRequest(async () => ({ access_token: 'account-token' }), 'provider-token', fetcher);
    expect(fetcher).toHaveBeenCalledWith('/api/reseller/mercadopago', { method: 'POST', headers: { Authorization: 'Bearer account-token', Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ mp_access_token: 'provider-token' }) });
  });
  it('does not send a request without an account session', async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(resellerMercadoPagoRequest(async () => null, 'provider-token', fetcher)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('stores encrypted credentials only for the verified account', async () => {
    const response = await handleResellerMercadoPagoRequest(request({ mp_access_token: 'provider-token' }));
    expect(response.status).toBe(200);
    expect(mocks.encrypt).toHaveBeenCalledWith('provider-token');
    expect(mocks.upsert).toHaveBeenCalledWith({ user_id: 'verified-user', token_ciphertext: 'encrypted-test-value', updated_at: expect.any(String) }, { onConflict: 'user_id' });
    expect(await response.json()).toEqual({ connected: true, success: true });
  });
  it('rejects unauthenticated writes', async () => {
    expect((await handleResellerMercadoPagoRequest(request({ mp_access_token: 'provider-token' }, false))).status).toBe(401);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('rejects an invalid bearer token', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: {} });
    expect((await handleResellerMercadoPagoRequest(request({ mp_access_token: 'provider-token' }))).status).toBe(401);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('rejects a caller supplied owner', async () => {
    expect((await handleResellerMercadoPagoRequest(request({ mp_access_token: 'provider-token', user_id: 'other-user' }))).status).toBe(400);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('never returns the stored credential when reading status', async () => {
    const response = await handleResellerMercadoPagoRequest(new Request('http://localhost/api/reseller/mercadopago', { headers: { Authorization: 'Bearer account-token' } }));
    expect(mocks.eq).toHaveBeenCalledWith('user_id', 'verified-user');
    expect(await response.json()).toEqual({ connected: true });
  });
  it('does not confirm a failed save', async () => {
    mocks.upsert.mockResolvedValue({ error: {} });
    const response = await handleResellerMercadoPagoRequest(request({ mp_access_token: 'provider-token' }));
    expect(response.status).toBe(500);
    expect(await response.json()).not.toHaveProperty('connected');
  });
  it('rejects HTTP errors and HTML fallbacks', async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(resellerMercadoPagoRequest(async () => ({ access_token: 'account-token' }), 'provider-token', fetcher)).rejects.toThrow();
    fetcher.mockResolvedValueOnce(new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }));
    await expect(resellerMercadoPagoRequest(async () => ({ access_token: 'account-token' }), 'provider-token', fetcher)).rejects.toThrow();
  });
});