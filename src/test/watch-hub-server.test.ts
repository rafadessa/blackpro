import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleWatchHubPost } from '@/lib/watch-hub.server';

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), upsert: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: mocks.getUser }, from: () => ({ upsert: mocks.upsert }) }),
}));

function request(body: unknown, authenticated = true) {
  return new Request('http://localhost/api/reseller/watch-hub', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: 'Bearer test-token' } : {}) },
    body: JSON.stringify(body),
  });
}

describe('Watch Hub reseller endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('SUPABASE_URL', 'https://example.test');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-public-key');
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'verified-user' } }, error: null });
    mocks.upsert.mockResolvedValue({ error: null });
  });
  it('saves the code for the verified account only', async () => {
    const response = await handleWatchHubPost(request({ watch_hub_code: 'provedor-123' }));
    expect(response.status).toBe(200);
    expect(mocks.getUser).toHaveBeenCalledWith('test-token');
    expect(mocks.upsert).toHaveBeenCalledWith({ user_id: 'verified-user', watch_hub_code: 'provedor-123' }, { onConflict: 'user_id' });
    expect(await response.json()).toEqual({ success: true });
  });
  it('rejects unauthenticated writes', async () => {
    expect((await handleWatchHubPost(request({ watch_hub_code: 'provedor-123' }, false))).status).toBe(401);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('rejects invalid bearer tokens', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'Invalid token' } });
    expect((await handleWatchHubPost(request({ watch_hub_code: 'provedor-123' }))).status).toBe(401);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('rejects a caller-supplied account ID', async () => {
    expect((await handleWatchHubPost(request({ watch_hub_code: 'provedor-123', user_id: 'another-user' }))).status).toBe(400);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it('does not report success when persistence fails', async () => {
    mocks.upsert.mockResolvedValue({ error: { message: 'Write failed' } });
    expect((await handleWatchHubPost(request({ watch_hub_code: 'provedor-123' }))).status).toBe(500);
  });
});