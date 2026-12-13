type Session = { access_token: string } | null;

export async function saveWatchHubCode(
  code: string,
  getSession: () => Promise<Session>,
  request: typeof fetch = fetch,
) {
  const value = code.trim();
  if (!value) throw new Error('Digite o Código Watch Hub.');
  const session = await getSession();
  if (!session?.access_token) throw new Error('Entre novamente para salvar o código.');
  const response = await request('/api/reseller/watch-hub', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ watch_hub_code: value }),
  });
  if (response.status === 401) throw new Error('Sua sessão expirou. Entre novamente para salvar.');
  if (!response.ok) throw new Error('Não foi possível salvar o código Watch Hub. Tente novamente.');
  // A missing endpoint can fall back to the site's HTML page with status 200.
  if (response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('O endereço de salvamento Watch Hub ainda não está disponível.');
  }
}