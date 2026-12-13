import { afterEach, describe, expect, it } from 'vitest';
import { clearJoseSession, readJoseSession, saveJoseSession, JOSE_TOKEN_KEY, JOSE_USER_KEY } from '@/lib/jose-session';

afterEach(() => localStorage.clear());
describe('External José authentication', () => {
  it('persists and restores exactly the token and user without a refresh token or API key', () => {
    const session = { token: 'external-jwt', user: { id: '42', name: 'Revenda externa', email: 'revenda@example.test', wallet_balance: 34.88, natv_credits: 150, has_natv_key: true, watch_hub_code: 'hub-42', has_maxplayer_token: true, has_mp_token: false, is_vip: false } };
    saveJoseSession(session);
    expect(readJoseSession()).toEqual(session);
    expect(Object.keys(localStorage).sort()).toEqual([JOSE_TOKEN_KEY, JOSE_USER_KEY].sort());
    clearJoseSession();
    expect(readJoseSession()).toBeNull();
  });
  it('does not restore a partial or malformed stored login', () => {
    localStorage.setItem(JOSE_TOKEN_KEY, 'external-jwt');
    expect(readJoseSession()).toBeNull();
    localStorage.setItem(JOSE_USER_KEY, 'invalid json');
    expect(readJoseSession()).toBeNull();
  });
});