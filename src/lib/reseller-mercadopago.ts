type SessionReader = () => Promise<{ access_token: string } | null>;

export async function resellerMercadoPagoRequest(getSession: SessionReader, token?: string, request: typeof fetch = fetch) {
  if (token !== undefined && !token.trim()) throw new Error('Informe seu Access Token do Mercado Pago.');
  const session = await getSession();
  if (!session?.access_token) throw new Error('Entre novamente para configurar o Mercado Pago.');
  const response = await request('/api/reseller/mercadopago', {
    method: token === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    ...(token === undefined ? {} : { body: JSON.stringify({ mp_access_token: token.trim() }) }),
  });
  if (!response.ok) throw new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível salvar o Mercado Pago. Tente novamente.');
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('O serviço Mercado Pago não está disponível.');
  const result: unknown = await response.json();
  if (!result || typeof result !== 'object' || !('connected' in result) || typeof result.connected !== 'boolean') throw new Error('Resposta inválida do serviço Mercado Pago.');
  if (token !== undefined && !result.connected) throw new Error('Não foi possível salvar a conexão Mercado Pago.');
  return { connected: result.connected };
}