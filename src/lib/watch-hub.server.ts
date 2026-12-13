import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';

const codeInput = z.object({ watch_hub_code: z.string().trim().min(1).max(4096) }).strict();

export async function handleWatchHubPost(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return Response.json({ error: 'Acesso não autorizado.' }, { status: 401 });

  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) return Response.json({ error: 'Serviço indisponível.' }, { status: 503 });

  const account = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  try {
    const { data, error: authError } = await account.auth.getUser(token);
    if (authError || !data.user) return Response.json({ error: 'Acesso não autorizado.' }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch { return Response.json({ error: 'JSON inválido.' }, { status: 400 }); }
    const parsed = codeInput.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Código Watch Hub inválido.' }, { status: 400 });

    const { error } = await account.from('jose_settings').upsert({
      user_id: data.user.id,
      watch_hub_code: parsed.data.watch_hub_code,
    }, { onConflict: 'user_id' });
    if (error) return Response.json({ error: 'Não foi possível salvar o código.' }, { status: 500 });
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Não foi possível salvar o código.' }, { status: 500 });
  }
}