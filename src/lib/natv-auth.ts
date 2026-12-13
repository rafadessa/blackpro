import { z } from 'zod';
import { JOSE_BACKEND_URL } from './jose-backend';

export const natvLoginInput = z.object({ natv_api_key: z.string().trim().min(1, 'Informe sua chave NATV.').max(2000) }).strict();
export const natvResellerSchema = z.object({
  id: z.number().int().positive(), username: z.string().min(1), credits: z.number().finite(),
  status: z.number().int(), active_user_count: z.number().int().nonnegative(), user_count: z.number().int().nonnegative(),
  is_vip: z.boolean().optional(),
});
export const joseAccountSchema = z.object({
  id: z.coerce.string().min(1), name: z.string().min(1), natv_credits: z.coerce.number().finite(),
  wallet_balance: z.coerce.number().finite(), is_vip: z.boolean(),
});
export type JoseAccount = z.infer<typeof joseAccountSchema>;
export type NatvReseller = z.infer<typeof natvResellerSchema>;

export function accountFromPanel(id: string, panel: NatvReseller, balanceCents: number): JoseAccount {
  return { id, name: panel.username, natv_credits: panel.credits, wallet_balance: balanceCents / 100, is_vip: panel.is_vip === true };
}

export function walletCaption(account: Pick<JoseAccount, 'wallet_balance' | 'is_vip'>) {
  return account.is_vip ? 'VIP Ilimitado' : account.wallet_balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const natvLoginResponseSchema = z.object({
  token: z.string().min(1),
  user: joseAccountSchema.extend({
    email: z.string().optional(),
    has_natv_key: z.boolean().optional(),
    watch_hub_code: z.string().nullable().optional(),
    has_maxplayer_token: z.boolean().optional(),
    has_mp_token: z.boolean().optional(),
  }).passthrough(),
});
export type NatvLoginResult = z.infer<typeof natvLoginResponseSchema>;
export async function requestNatvLogin(apiKey: string) {
  natvLoginInput.parse({ natv_api_key: apiKey.trim() });
  const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ natv_api_key: apiKey.trim() }) };
  const response = await fetch(`${JOSE_BACKEND_URL}/api/auth/natv-login`, options);
  // Read once and validate the actual body, even if Content-Type is incorrect.
  // Invalid JSON must surface the backend response, not a browser parser error.
  const rawResponse = await response.text();
  let result: unknown;
  try { result = JSON.parse(rawResponse); }
  catch { throw new Error(rawResponse); }
  if (!response.ok) {
    const error = z.object({ error: z.string() }).safeParse(result);
    throw new Error(error.success ? error.data.error : `${response.status} ${response.statusText}`.trim());
  }
  return natvLoginResponseSchema.parse(result);
}