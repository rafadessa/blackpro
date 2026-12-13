import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLeads, fetchMessages, sendMessage, toggleLeadAi, LEADS_POLL_INTERVAL, MESSAGES_POLL_INTERVAL } from '@/lib/jose-chat';

afterEach(() => vi.unstubAllGlobals());
const base = 'https://bot-streaming-jose-api.celuyv.easypanel.host';
describe('José external live chat', () => {
  it('polls leads every 5 seconds', () => expect(LEADS_POLL_INTERVAL).toBe(5000));
  it('polls open messages every 4 seconds', () => expect(MESSAGES_POLL_INTERVAL).toBe(4000));
  it('fetches real leads with the JWT and preserves stages and human handoff', async () => {
    const fetch = vi.fn(async () => Response.json([{ id: 42, name: 'Ana', last_message: 'Olá', stage: 'TESTE', needs_human: true, pause_ai: true }]));
    vi.stubGlobal('fetch', fetch);
    const leads = await fetchLeads('jwt-test');
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`${base}/api/leads`, { method: 'GET', headers: { Authorization: 'Bearer jwt-test', 'Content-Type': 'application/json' } });
    expect(leads[0]).toMatchObject({ id: '42', name: 'Ana', last_message: 'Olá', stage: 'TESTE', needs_human: true, ai_paused: true });
  });
  it('fetches the selected lead messages and preserves each sender', async () => {
    const messages = [{ id: 1, text: 'Olá', sender: 'client' }, { id: 2, text: 'Sou o José', sender: 'jose_ai' }, { id: 3, text: 'Estou aqui', sender: 'human' }];
    const fetch = vi.fn(async () => Response.json({ messages }));
    vi.stubGlobal('fetch', fetch);
    expect(await fetchMessages('jwt-test', '42')).toEqual(messages.map(message => ({ ...message, id: String(message.id) })));
    expect(fetch).toHaveBeenCalledWith(`${base}/api/leads/42/messages`, { method: 'GET', headers: { Authorization: 'Bearer jwt-test', 'Content-Type': 'application/json' } });
  });
  it('posts exactly the trimmed human text to the selected lead', async () => {
    const fetch = vi.fn(async () => Response.json({ message: { id: '9', text: 'Minha resposta', sender: 'human' } }));
    vi.stubGlobal('fetch', fetch);
    expect(await sendMessage('jwt-test', '42', '  Minha resposta  ')).toMatchObject({ id: '9', text: 'Minha resposta', sender: 'human' });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`${base}/api/leads/42/messages`, { method: 'POST', headers: { Authorization: 'Bearer jwt-test', 'Content-Type': 'application/json' }, body: '{"text":"Minha resposta"}' });
  });
  it.each([true, false])('posts pause_ai=%s to toggle AI', async paused => {
    const fetch = vi.fn(async () => Response.json({ success: true }));
    vi.stubGlobal('fetch', fetch);
    await toggleLeadAi('jwt-test', '42', paused);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(`${base}/api/leads/42/toggle-ai`, { method: 'POST', headers: { Authorization: 'Bearer jwt-test', 'Content-Type': 'application/json' }, body: JSON.stringify({ pause_ai: paused }) });
  });
  it('does not make requests without a JWT', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(fetchLeads('')).rejects.toThrow('Entre na sua conta');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('preserves backend errors and never confirms a failed send', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'WhatsApp desconectado' }, { status: 502 })));
    await expect(sendMessage('jwt-test', '42', 'Olá')).rejects.toThrow('WhatsApp desconectado');
  });
  it('does not treat HTML fallback as successful messages', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Cannot GET</html>')));
    await expect(fetchMessages('jwt-test', '42')).rejects.toThrow('<html>Cannot GET</html>');
  });
  it('forwards cancellation so closing chat stops outstanding reads', async () => {
    const controller = new AbortController();
    const fetch = vi.fn(async () => Response.json([])); vi.stubGlobal('fetch', fetch);
    await fetchMessages('jwt-test', '42', controller.signal);
    expect(fetch).toHaveBeenCalledWith(`${base}/api/leads/42/messages`, expect.objectContaining({ signal: controller.signal }));
  });
});