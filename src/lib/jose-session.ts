import { natvLoginResponseSchema, type NatvLoginResult } from './natv-auth';

export const JOSE_TOKEN_KEY = 'jose_token';
export const JOSE_USER_KEY = 'jose_user';
export const JOSE_AUTH_EVENT = 'jose-auth-change';

// This is browser UI state, not server authorization. Private endpoints must
// independently verify the backend bearer token before returning any records.
export function readJoseSession(storage?: Storage): NatvLoginResult | null {
  if (!storage && typeof window === 'undefined') return null;
  const source = storage ?? window.localStorage;
  try {
    const token = source.getItem(JOSE_TOKEN_KEY);
    const rawUser = source.getItem(JOSE_USER_KEY);
    if (!token || !rawUser) return null;
    const parsed = natvLoginResponseSchema.safeParse({ token, user: JSON.parse(rawUser) });
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export function saveJoseSession(session: NatvLoginResult, storage: Storage = window.localStorage) {
  const valid = natvLoginResponseSchema.parse(session);
  try {
    storage.setItem(JOSE_USER_KEY, JSON.stringify(valid.user));
    storage.setItem(JOSE_TOKEN_KEY, valid.token);
  } catch (error) {
    storage.removeItem(JOSE_USER_KEY);
    storage.removeItem(JOSE_TOKEN_KEY);
    throw error;
  }
}

export function clearJoseSession(storage: Storage = window.localStorage) {
  storage.removeItem(JOSE_TOKEN_KEY);
  storage.removeItem(JOSE_USER_KEY);
}