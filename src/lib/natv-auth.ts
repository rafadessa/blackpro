import { z } from 'zod';
import { JOSE_BACKEND_URL } from './jose-backend';

export const natvLoginInput = z
  .object({ natv_api_key: z.string().trim().min(1, 'Informe seu Token da API Sigma.').max(2000) })
  .strict();

export const sigmaLoginInput = z
  .object({ sigma_api_token: z.string().trim().min(1, 'Informe seu Token da API Sigma.').max(2000) })
  .strict();

export const notifiqueLoginInput = z
  .object({ notifique_token: z.string().trim().min(1, 'Informe sua Chave de API do Notifique.').max(2000) })
  .strict();

export const natvResellerSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  credits: z.number().finite(),
  status: z.number().int(),
  active_user_count: z.number().int().nonnegative(),
  user_count: z.number().int().nonnegative(),
  is_vip: z.boolean().optional(),
});

export const joseAccountSchema = z.object({
  id: z.coerce.string().min(1),
  name: z.string().min(1),
  natv_credits: z.coerce.number().finite().default(0),
  wallet_balance: z.coerce.number().finite().default(0),
  is_vip: z.boolean().default(false),
});

export type JoseAccount = z.infer<typeof joseAccountSchema>;
export type NatvReseller = z.infer<typeof natvResellerSchema>;

export function accountFromPanel(id: string, panel: NatvReseller, balanceCents: number): JoseAccount {
  return {
    id,
    name: panel.username,
    natv_credits: panel.credits,
    wallet_balance: balanceCents / 100,
    is_vip: panel.is_vip === true,
  };
}

export function walletCaption(account: Pick<JoseAccount, 'wallet_balance' | 'is_vip'>) {
  return account.is_vip
    ? 'VIP Ilimitado'
    : account.wallet_balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const natvLoginResponseSchema = z
  .object({
    token: z.string().min(1),
    servidores: z.array(z.record(z.string(), z.unknown())).optional(),
    user: joseAccountSchema
      .extend({
        email: z.string().optional(),
        sigma_credits: z.coerce.number().finite().optional(),
        has_natv_key: z.boolean().optional(),
        has_sigma_token: z.boolean().optional(),
        has_notifique_token: z.boolean().optional(),
        gestor_provider: z.string().optional(),
        auth_provider: z.string().optional(),
        notifique_server_id: z.string().optional(),
        watch_hub_code: z.string().nullable().optional(),
        has_maxplayer_token: z.boolean().optional(),
        has_mp_token: z.boolean().optional(),
        support_whatsapp: z.string().optional(),
        bot_name: z.string().optional(),
      })
      .passthrough(),
  })
  .passthrough();

export type NatvLoginResult = z.infer<typeof natvLoginResponseSchema>;

async function postAuthRequest(endpoint: string, payload: Record<string, string>) {
  const response = await fetch(`${JOSE_BACKEND_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawResponse = await response.text();
  let result: unknown;
  try {
    result = JSON.parse(rawResponse);
  } catch {
    throw new Error(rawResponse || 'Resposta inválida do servidor.');
  }

  if (!response.ok) {
    const error = z.object({ error: z.string() }).safeParse(result);
    throw new Error(error.success ? error.data.error : `${response.status} ${response.statusText}`.trim());
  }

  return natvLoginResponseSchema.parse(result);
}

export async function requestSigmaLogin(apiToken: string) {
  const clean = apiToken.trim();
  sigmaLoginInput.parse({ sigma_api_token: clean });
  return postAuthRequest('/api/auth/sigma-login', { sigma_api_token: clean });
}

export async function requestNatvLogin(apiKey: string) {
  const clean = apiKey.trim();
  natvLoginInput.parse({ natv_api_key: clean });
  return postAuthRequest('/api/auth/sigma-login', { sigma_api_token: clean, natv_api_key: clean });
}

export async function requestNotifiqueLogin(notifiqueToken: string) {
  const clean = notifiqueToken.trim();
  notifiqueLoginInput.parse({ notifique_token: clean });
  return postAuthRequest('/api/auth/notifique-login', { notifique_token: clean });
}