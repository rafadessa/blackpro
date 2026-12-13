import { describe, expect, it, vi } from 'vitest';
import { saveWatchHubCode } from '@/lib/watch-hub';

describe('Watch Hub saving', () => {
  it('posts the provider code with the authenticated bearer token', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    await saveWatchHubCode(' provedor-123 ', async () => ({ access_token: 'test-session' }), request);
    expect(request).toHaveBeenCalledWith('/api/reseller/watch-hub', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-session', 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ watch_hub_code: 'provedor-123' }),
    });
  });
  it('does not send unauthenticated requests', async () => {
    const request = vi.fn<typeof fetch>();
    await expect(saveWatchHubCode('provedor-123', async () => null, request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
  it('does not send blank codes', async () => {
    const request = vi.fn<typeof fetch>();
    await expect(saveWatchHubCode(' ', async () => ({ access_token: 'test-session' }), request)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });
  it('rejects failed saves rather than reporting success', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 500 }));
    await expect(saveWatchHubCode('provedor-123', async () => ({ access_token: 'test-session' }), request)).rejects.toThrow();
  });
  it('rejects HTML fallback responses for an unavailable endpoint', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html></html>', { headers: { 'content-type': 'text/html' } }));
    await expect(saveWatchHubCode('provedor-123', async () => ({ access_token: 'test-session' }), request)).rejects.toThrow();
  });
});