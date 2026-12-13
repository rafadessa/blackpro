import { natvResellerSchema } from './natv-auth';

export async function readNatvPanel(apiKey: string) {
  const response = await fetch('https://revenda.pixbot.link/reseller/me', {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000), redirect: 'error',
  });
  if (response.status === 401 || response.status === 403) throw new Error('Chave NATV inválida ou sem autorização.');
  if (!response.ok) throw new Error('O painel NATV está indisponível. Tente novamente.');
  const parsed = natvResellerSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error('O painel NATV retornou dados inválidos.');
  if (parsed.data.status !== 1) throw new Error('Esta revenda está bloqueada no painel NATV.');
  return parsed.data;
}