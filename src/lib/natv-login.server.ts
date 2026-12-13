import { createClient } from '@supabase/supabase-js';
import { accountFromPanel, natvLoginInput } from './natv-auth';
import { readNatvPanel } from './natv-panel.server';

const noStore = { 'Cache-Control': 'no-store' };
function fail(error: string, status: number) { return Response.json({ error }, { status, headers: noStore }); }

export async function handleNatvLogin(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail('Origem não autorizada.', 403);
  let input: unknown;
  try { input = await request.json(); } catch { return fail('Informe uma chave NATV válida.', 400); }
  const parsed = natvLoginInput.safeParse(input);
  if (!parsed.success) return fail('Informe uma chave NATV válida.', 400);
  let panel;
  try { panel = await readNatvPanel(parsed.data.natv_api_key); }
  catch (error) { return fail(error instanceof Error && /Chave NATV|bloqueada/.test(error.message) ? error.message : 'Não foi possível consultar o NATV. Tente novamente.', error instanceof Error && /Chave NATV|bloqueada/.test(error.message) ? 401 : 502); }

  // Privileged session issuance starts only after the upstream key is verified.
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { encryptNatvKey, decryptNatvKey } = await import('./natv-crypto.server');
    const { data: connection, error: lookupError } = await supabaseAdmin.from('natv_connections').select('user_id').eq('natv_reseller_id', panel.id).maybeSingle();
    if (lookupError) throw lookupError;
    let ownerId = connection?.user_id;
    if (!ownerId) {
      // Legacy accounts are linked only after validating their saved key against
      // the same immutable upstream ID; matching a display name is insufficient.
      const { data: legacy, error } = await supabaseAdmin.from('natv_connections').select('user_id,key_ciphertext').is('natv_reseller_id', null).eq('reseller_name', panel.username);
      if (error) throw error;
      const owners: string[] = [];
      for (const candidate of legacy ?? []) {
        try { if ((await readNatvPanel(decryptNatvKey(candidate.key_ciphertext))).id === panel.id) owners.push(candidate.user_id); }
        catch { /* An expired legacy key cannot prove ownership. */ }
      }
      if (owners.length > 1) return fail('Há mais de uma conta vinculada a esta revenda. O acesso precisa ser revisado.', 409);
      ownerId = owners[0];
    }
    let email = `natv-${panel.id}@accounts.jose.invalid`;
    if (ownerId) {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(ownerId);
      if (error || !data.user?.email) throw new Error('Conta indisponível.');
      email = data.user.email;
    }
    const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: 'magiclink', email });
    if (linkError || !link.user || !link.properties?.hashed_token) throw new Error('Não foi possível emitir o acesso.');
    if (ownerId && link.user.id !== ownerId) throw new Error('Identidade de acesso inválida.');
    ownerId = link.user.id;
    if (email.endsWith('@accounts.jose.invalid')) {
      // Synthetic addresses are transport identifiers, not email credentials.
      // Reset any password pre-registered against that address before issuing
      // a session, preventing password-based account pre-hijacking.
      const { error } = await supabaseAdmin.auth.admin.updateUserById(ownerId, { password: `${crypto.randomUUID()}${crypto.randomUUID()}` });
      if (error) throw error;
    }
    const url = process.env['SUPABASE_URL'];
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('Acesso indisponível.');
    const auth = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (key.startsWith('sb_') && headers.get('authorization') === `Bearer ${key}`) headers.delete('authorization'); headers.set('apikey', key); return fetch(input, { ...init, headers }); } },
    });
    const { data: verified, error: verificationError } = await auth.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: 'magiclink' });
    if (verificationError || !verified.session || verified.user?.id !== ownerId) throw new Error('Não foi possível validar o acesso.');
    const { error: saveError } = await supabaseAdmin.from('natv_connections').upsert({
      user_id: ownerId, natv_reseller_id: panel.id, key_ciphertext: encryptNatvKey(parsed.data.natv_api_key),
      reseller_name: panel.username, credits: panel.credits, active_clients: panel.active_user_count, updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (saveError) throw saveError;
    // Read money as the verified caller, never from upstream or browser input.
    const { data: wallet, error: walletError } = await auth.from('jose_wallets').select('balance_cents').eq('user_id', ownerId).maybeSingle();
    if (walletError) throw walletError;
    return Response.json({ token: verified.session.access_token, refresh_token: verified.session.refresh_token,
      user: accountFromPanel(ownerId, panel, wallet?.balance_cents ?? 0),
    }, { headers: noStore });
  } catch { return fail('Não foi possível concluir o acesso. Tente novamente.', 503); }
}