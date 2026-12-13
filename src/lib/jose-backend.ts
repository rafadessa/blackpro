export const JOSE_BACKEND_URL = 'https://bot-streaming-jose-api.celuyv.easypanel.host';
export function joseBackendHeaders(token: string) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}