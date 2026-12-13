import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleNatvLogin } from '@/lib/natv-login.server';

const mocks = vi.hoisted(() => ({ panel: vi.fn(), from: vi.fn(), generateLink: vi.fn(), getUserById: vi.fn(), updateUserById: vi.fn(), verifyOtp: vi.fn(), wallet: vi.fn(), encrypt: vi.fn() }));
vi.mock('@/lib/natv-panel.server', () => ({ readNatvPanel: mocks.panel }));
vi.mock('@/lib/natv-crypto.server', () => ({ encryptNatvKey: mocks.encrypt, decryptNatvKey: vi.fn(() => 'legacy-key') }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: mocks.from, auth: { admin: { generateLink: mocks.generateLink, getUserById: mocks.getUserById, updateUserById: mocks.updateUserById } } } }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { verifyOtp: mocks.verifyOtp }, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.wallet }) }) }) }) }));
const uid = 'd32d96ca-2918-4d87-b38e-d1d5583e11fc';
const panel = { id: 123421, username: 'revenda', credits: 150, status: 1, active_user_count: 20, user_count: 25 };
function request(body: unknown = { natv_api_key: 'example-key' }) { return new Request('https://jose.example/api/auth/natv-login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://jose.example' }, body: JSON.stringify(body) }); }
beforeEach(() => { vi.clearAllMocks(); });
describe('NATV login trust boundary', () => {
  it('rejects cross-origin requests without querying NATV', async () => {
    const req = request(); req.headers.set('origin', 'https://attacker.example');
    expect((await handleNatvLogin(req)).status).toBe(403);
    expect(mocks.panel).not.toHaveBeenCalled();
  });
  it('rejects caller-supplied identity before querying NATV', async () => {
    expect((await handleNatvLogin(request({ natv_api_key: 'example-key', user_id: uid }))).status).toBe(400);
    expect(mocks.panel).not.toHaveBeenCalled();
  });
  it('does not access privileged records or mint sessions for an invalid key', async () => {
    mocks.panel.mockRejectedValue(new Error('Chave NATV inválida ou sem autorização.'));
    expect((await handleNatvLogin(request())).status).toBe(401);
    expect(mocks.from).not.toHaveBeenCalled(); expect(mocks.generateLink).not.toHaveBeenCalled();
  });
  it('keeps the existing UUID for the same immutable NATV identity', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://auth.example'); vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');
    mocks.panel.mockResolvedValue(panel);
    const save = vi.fn(async () => ({ error: null }));
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { user_id: uid }, error: null }) }) }), upsert: save });
    mocks.getUserById.mockResolvedValue({ data: { user: { id: uid, email: 'legacy@example.test' } }, error: null });
    mocks.generateLink.mockResolvedValue({ data: { user: { id: uid }, properties: { hashed_token: 'single-use-test-hash' } }, error: null });
    mocks.verifyOtp.mockResolvedValue({ data: { user: { id: uid }, session: { access_token: 'test-jwt', refresh_token: 'test-refresh' } }, error: null });
    mocks.wallet.mockResolvedValue({ data: { balance_cents: 3488 }, error: null });
    mocks.encrypt.mockReturnValue('encrypted-key');
    const response = await handleNatvLogin(request()); const body = await response.json();
    expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toBe('no-store');
    expect(body.user).toEqual({ id: uid, name: 'revenda', natv_credits: 150, wallet_balance: 34.88, is_vip: false });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ user_id: uid, natv_reseller_id: 123421, key_ciphertext: 'encrypted-key' }), { onConflict: 'user_id' });
    expect(body).not.toHaveProperty('natv_api_key');
    vi.unstubAllEnvs();
  });
  it('resets a synthetic account password before exchanging its one-time code', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://auth.example'); vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');
    mocks.panel.mockResolvedValue(panel);
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }), is: () => ({ eq: async () => ({ data: [], error: null }) }) }), upsert: async () => ({ error: null }) });
    mocks.generateLink.mockResolvedValue({ data: { user: { id: uid }, properties: { hashed_token: 'single-use-test-hash' } }, error: null });
    mocks.updateUserById.mockResolvedValue({ error: null });
    mocks.verifyOtp.mockResolvedValue({ data: { user: { id: uid }, session: { access_token: 'test-jwt', refresh_token: 'test-refresh' } }, error: null });
    mocks.wallet.mockResolvedValue({ data: null, error: null });
    expect((await handleNatvLogin(request())).status).toBe(200);
    expect(mocks.generateLink).toHaveBeenCalledWith({ type: 'magiclink', email: 'natv-123421@accounts.jose.invalid' });
    expect(mocks.updateUserById).toHaveBeenCalledWith(uid, expect.objectContaining({ password: expect.any(String) }));
    const updateOrder = mocks.updateUserById.mock.invocationCallOrder[0];
    const verifyOrder = mocks.verifyOtp.mock.invocationCallOrder[0];
    expect(typeof updateOrder).toBe('number'); expect(typeof verifyOrder).toBe('number');
    if (updateOrder === undefined || verifyOrder === undefined) throw new Error('Session operations were not executed');
    expect(updateOrder).toBeLessThan(verifyOrder);
    vi.unstubAllEnvs();
  });
});