import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { accountFromPanel } from './natv-auth';

export const getJoseAccount = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { decryptNatvKey } = await import('./natv-crypto.server');
  const { readNatvPanel } = await import('./natv-panel.server');
  const { data, error } = await supabaseAdmin.from('natv_connections').select('key_ciphertext,natv_reseller_id').eq('user_id', context.userId).maybeSingle();
  if (error) throw new Error('Não foi possível consultar a conexão NATV.');
  if (!data) return null;
  const panel = await readNatvPanel(decryptNatvKey(data.key_ciphertext));
  if (data.natv_reseller_id !== null && panel.id !== data.natv_reseller_id) throw new Error('A identidade do painel NATV mudou. Entre novamente.');
  const { data: wallet, error: walletError } = await context.supabase.from('jose_wallets').select('balance_cents').eq('user_id', context.userId).maybeSingle();
  if (walletError) throw new Error('Não foi possível consultar a carteira.');
  return accountFromPanel(context.userId, panel, wallet?.balance_cents ?? 0);
});