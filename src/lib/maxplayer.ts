type Session = { access_token: string } | null;
type SessionReader = () => Promise<Session>;

export async function maxPlayerRequest(getSession: SessionReader, token?: string, request: typeof fetch = fetch) {
  if (token !== undefined && !token.trim()) throw new Error('Informe seu token MaxPlayer.');
  const session = await getSession();
  if (!session?.access_token) throw new Error('Entre novamente para configurar o MaxPlayer.');
  const response = await request('/api/reseller/maxplayer', {
    method: token === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    ...(token === undefined ? {} : { body: JSON.stringify({ maxplayer_token: token.trim() }) }),
  });
  if (!response.ok) throw new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível configurar o MaxPlayer. Tente novamente.');
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('O serviço MaxPlayer não está disponível.');
  const result: unknown = await response.json();
  if (!result || typeof result !== 'object' || !('connected' in result) || typeof result.connected !== 'boolean') throw new Error('Resposta inválida do serviço MaxPlayer.');
  if (token !== undefined && !result.connected) throw new Error('Não foi possível salvar a conexão MaxPlayer.');
  return { connected: result.connected };
}