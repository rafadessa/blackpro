export const JOSE_BACKEND_URL = (
  import.meta.env.VITE_API_URL || 'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

export function joseBackendHeaders(token: string) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}