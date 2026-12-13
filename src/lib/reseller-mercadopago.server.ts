import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { encryptResellerMercadoPagoToken } from './reseller-mercadopago-crypto.server';

const inputSchema = z.object({ mp_access_token: z.string().trim().min(1).max(16000) }).strict();

export async function handleResellerMercadoPagoRequest(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return Response.json({ error: 'Acesso não autorizado.' }, { status: 401 });
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) return Response.json({ error: 'Serviço indisponível.' }, { status: 503 });
  const account = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => { const headers = new Headers(init?.headers); headers.set('apikey', key); return fetch(input, { ...init, headers }); },
    },
  });
  try {
    const { data, error: authError } = await account.auth.getUser(token);
    if (authError || !data.user) return Response.json({ error: 'Acesso não autorizado.' }, { status: 401 });
    // Service-only credential access is scoped solely to the verified caller.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (request.method === 'GET') {
      const { data: connection, error } = await supabaseAdmin.from('reseller_mercadopago_connections').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (error) return Response.json({ error: 'Não foi possível consultar a conexão.' }, { status: 500 });
      return Response.json({ connected: !!connection }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (request.method !== 'POST') return Response.json({ error: 'Método não permitido.' }, { status: 405 });
    let body: unknown;
    try { body = await request.json(); } catch { return Response.json({ error: 'JSON inválido.' }, { status: 400 }); }
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Informe um Access Token do Mercado Pago válido.' }, { status: 400 });
    const { error } = await supabaseAdmin.from('reseller_mercadopago_connections').upsert({
      user_id: data.user.id,
      token_ciphertext: encryptResellerMercadoPagoToken(parsed.data.mp_access_token),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (error) return Response.json({ error: 'Não foi possível salvar a conexão.' }, { status: 500 });
    return Response.json({ connected: true, success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Não foi possível configurar o Mercado Pago.' }, { status: 500 });
  }
}