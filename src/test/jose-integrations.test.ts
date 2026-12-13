import { afterEach, describe, expect, it, vi } from 'vitest';
import { postJoseIntegration, whatsappQrSource, type Integration } from '@/lib/jose-integrations';
import { saveJoseSession, JOSE_TOKEN_KEY } from '@/lib/jose-session';
const backend = 'https://bot-streaming-jose-api.celuyv.easypanel.host';
function login() {
  saveJoseSession({ token: 'stored-jwt', user: { id: '42', name: 'Revenda', wallet_balance: 34.88, natv_credits: 150, is_vip: false } });
}
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
describe('External integration POST contracts', () => {
  const cases: [Integration, string, Record<string, string>][] = [
    ['whatsapp', '/api/whatsapp/connect', {}],
    ['natv', '/api/natv/validate', { natv_api_key: 'natv-test' }],
    ['watch-hub', '/api/reseller/watch-hub', { watch_hub_code: 'hub-test' }],
    ['maxplayer', '/api/reseller/maxplayer', { maxplayer_token: 'max-test' }],
    ['mercadopago', '/api/reseller/mercadopago', { mp_access_token: 'mp-test' }],
  ];
  it.each(cases)('%s posts its exact JSON to the real backend with the stored JWT and JSON header', async (integration, path, body) => {
    login(); const fetch = vi.fn(async () => Response.json({ success: true })); vi.stubGlobal('fetch', fetch);
    await postJoseIntegration(integration, body);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`${backend}${path}`, { method: 'POST', headers: { Authorization: 'Bearer stored-jwt', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  });
  it('uses the current stored JWT rather than a stale token from another session', async () => {
    login(); localStorage.setItem(JOSE_TOKEN_KEY, 'updated-jwt');
    const fetch = vi.fn(async () => Response.json({ success: true })); vi.stubGlobal('fetch', fetch);
    await postJoseIntegration('whatsapp');
    expect(fetch).toHaveBeenCalledWith(`${backend}/api/whatsapp/connect`, expect.objectContaining({ headers: { Authorization: 'Bearer updated-jwt', 'Content-Type': 'application/json' } }));
  });
  it('makes no request without the saved login', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(postJoseIntegration('whatsapp')).rejects.toThrow('Entre novamente');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('preserves the exact backend error and does not confirm success', async () => {
    login(); vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Token expirado' }, { status: 401 })));
    await expect(postJoseIntegration('maxplayer', { maxplayer_token: 'test' })).rejects.toThrow('Token expirado');
  });
  it('rejects HTML and negative success responses', async () => {
    login(); vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Cannot POST</html>')));
    await expect(postJoseIntegration('mercadopago')).rejects.toThrow('<html>Cannot POST</html>');
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ success: false })));
    await expect(postJoseIntegration('natv')).rejects.toThrow('não confirmou');
  });
  it('keeps original network errors', async () => {
    login(); const error = new TypeError('Failed to fetch'); vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));
    await expect(postJoseIntegration('whatsapp')).rejects.toBe(error);
  });
  it('renders raw base64 QR data and accepts an image data prefix', () => {
    expect(whatsappQrSource('aGVsbG8=')).toBe('data:image/png;base64,aGVsbG8=');
    expect(whatsappQrSource('data:image/png;base64,aGVsbG8=')).toBe('data:image/png;base64,aGVsbG8=');
    expect(() => whatsappQrSource(undefined)).toThrow('não retornou');
    expect(() => whatsappQrSource('https://example.test/image')).toThrow('inválido');
  });
});