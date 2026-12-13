import { z } from 'zod';
import { JOSE_BACKEND_URL, joseBackendHeaders } from './jose-backend';

export const LEADS_POLL_INTERVAL = 5000;
export const MESSAGES_POLL_INTERVAL = 4000;
const idSchema = z.union([z.string().min(1), z.number()]).transform(String);
const leadSchema = z.object({
  id: idSchema, name: z.string().nullish(), phone: z.string().nullish(),
  last_message: z.union([z.string(), z.object({ text: z.string() })]).nullish(),
  stage: z.string().nullish(), needs_human: z.boolean().optional(),
  pause_ai: z.boolean().optional(), ai_paused: z.boolean().optional(),
}).passthrough().transform(lead => ({ ...lead, name: lead.name || lead.phone || 'Cliente',
  last_message: typeof lead.last_message === 'string' ? lead.last_message : lead.last_message?.text ?? '',
  stage: lead.stage || 'NOVO', needs_human: lead.needs_human === true,
  ai_paused: lead.ai_paused ?? lead.pause_ai ?? false,
}));
const messageSchema = z.object({
  id: idSchema.optional(), text: z.string(), sender: z.enum(['client', 'jose_ai', 'human']),
  created_at: z.string().optional(),
}).passthrough();
export type Lead = z.infer<typeof leadSchema>;
export type ChatMessage = z.infer<typeof messageSchema> & { pending?: boolean };

async function request(token: string, path: string, body?: object, signal?: AbortSignal): Promise<unknown> {
  if (!token) throw new Error('Entre na sua conta para acessar as conversas.');
  const response = await fetch(`${JOSE_BACKEND_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: joseBackendHeaders(token),
    ...(body ? { body: JSON.stringify(body) } : {}), ...(signal ? { signal } : {}),
  });
  const raw = await response.text();
  if (response.ok && response.status === 204) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { throw new Error(raw || `Erro ${response.status}`); }
  const error = z.object({ error: z.string() }).safeParse(data);
  if (!response.ok || error.success) throw new Error(error.success ? error.data.error : `Erro ${response.status}`);
  return data;
}
export async function fetchLeads(token: string, signal?: AbortSignal): Promise<Lead[]> {
  const data = await request(token, '/api/leads', undefined, signal);
  const result = z.union([z.array(leadSchema), z.object({ leads: z.array(leadSchema) }).transform(value => value.leads), z.object({ data: z.array(leadSchema) }).transform(value => value.data)]).safeParse(data);
  if (!result.success) throw new Error('O backend retornou uma lista de conversas inválida.');
  return result.data;
}
export async function fetchMessages(token: string, leadId: string, signal?: AbortSignal): Promise<ChatMessage[]> {
  const data = await request(token, `/api/leads/${encodeURIComponent(leadId)}/messages`, undefined, signal);
  const result = z.union([z.array(messageSchema), z.object({ messages: z.array(messageSchema) }).transform(value => value.messages), z.object({ data: z.array(messageSchema) }).transform(value => value.data)]).safeParse(data);
  if (!result.success) throw new Error('O backend retornou mensagens inválidas.');
  return result.data;
}
export async function sendMessage(token: string, leadId: string, text: string) {
  const value = text.trim();
  if (!value) throw new Error('Digite uma mensagem.');
  const data = await request(token, `/api/leads/${encodeURIComponent(leadId)}/messages`, { text: value });
  const direct = messageSchema.safeParse(data);
  if (direct.success) return direct.data;
  const wrapped = z.object({ message: messageSchema }).safeParse(data);
  return wrapped.success ? wrapped.data.message : null;
}
export async function toggleLeadAi(token: string, leadId: string, pauseAi: boolean) {
  await request(token, `/api/leads/${encodeURIComponent(leadId)}/toggle-ai`, { pause_ai: pauseAi });
}