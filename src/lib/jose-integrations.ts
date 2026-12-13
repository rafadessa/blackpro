import { z } from 'zod';
import { JOSE_BACKEND_URL, joseBackendHeaders } from './jose-backend';
import { readJoseSession } from './jose-session';

export type Integration = 'whatsapp' | 'natv' | 'watch-hub' | 'maxplayer' | 'mercadopago';
const paths: Record<Integration, string> = {
  whatsapp: '/api/whatsapp/connect', natv: '/api/natv/validate',
  'watch-hub': '/api/reseller/watch-hub', maxplayer: '/api/reseller/maxplayer', mercadopago: '/api/reseller/mercadopago',
};
export async function postJoseIntegration(integration: Integration, body: Record<string, string> = {}) {
  const session = readJoseSession();
  if (!session?.token) throw new Error('Entre novamente para configurar suas conexões.');
  const response = await fetch(`${JOSE_BACKEND_URL}${paths[integration]}`, {
    method: 'POST', headers: joseBackendHeaders(session.token), body: JSON.stringify(body),
  });
  const raw = await response.text();
  if (response.ok && response.status === 204) return {};
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error(raw || `Erro ${response.status}`); }
  const error = z.object({ error: z.string() }).safeParse(value);
  if (!response.ok || error.success) throw new Error(error.success ? error.data.error : `Erro ${response.status}`);
  const result = z.record(z.string(), z.unknown()).safeParse(value);
  if (!result.success) throw new Error('O backend retornou uma resposta inválida.');
  if (result.data['success'] === false || result.data['connected'] === false) throw new Error('O backend não confirmou a conexão.');
  return result.data;
}
export function whatsappQrSource(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('O backend não retornou o QR Code do WhatsApp.');
  const qr = value.trim();
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/.test(qr)) return qr;
  if (/^[A-Za-z0-9+/=\s]+$/.test(qr)) return `data:image/png;base64,${qr}`;
  throw new Error('O backend retornou um QR Code inválido.');
}