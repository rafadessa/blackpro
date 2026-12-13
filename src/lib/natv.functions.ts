import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const validateNatvPanel = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ apiKey: z.string().trim().min(1, 'Informe sua chave NATV.').max(2000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { readNatvPanel } = await import('./natv-panel.server');
    const reseller = await readNatvPanel(data.apiKey);
    const { encryptNatvKey } = await import('./natv-crypto.server');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: existing, error: lookupError } = await supabaseAdmin.from('natv_connections').select('natv_reseller_id').eq('user_id', context.userId).maybeSingle();
    if (lookupError) throw lookupError;
    if (existing?.natv_reseller_id != null && existing.natv_reseller_id !== reseller.id) throw new Error('Use a chave da mesma revenda. Para mudar de revenda, saia e entre novamente.');
    const { error } = await supabaseAdmin.from('natv_connections').upsert({ user_id: context.userId, natv_reseller_id: reseller.id, key_ciphertext: encryptNatvKey(data.apiKey), reseller_name: reseller.username, credits: reseller.credits, active_clients: reseller.active_user_count, updated_at: new Date().toISOString() });
    if (error) throw error;
    return { reseller: reseller.username, credits: reseller.credits, activeClients: reseller.active_user_count, totalClients: reseller.user_count };
  });
export const getNatvStatus = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('natv_connections').select('reseller_name, credits, active_clients, updated_at').eq('user_id', context.userId).maybeSingle();
  if (error) throw error;
  return data ? { connected: true as const, reseller: data.reseller_name, credits: Number(data.credits), activeClients: data.active_clients } : { connected: false as const };
});