export type Conversation = { id: string; name: string; channel: string; stage: string; preview: string; time: string; ai_paused: boolean };
export type Client = { id: string; name: string; phone: string; app: string; status: string };
export type Message = { id: string; body: string; sender: string };
export const demoConversations: Conversation[] = [
  { id: '1', name: 'Mariana Costa', channel: 'Vendas', stage: 'ESPERANDO VOCÊ', preview: 'Consigo pagar no cartão também?', time: 'agora', ai_paused: true },
  { id: '2', name: 'Lucas Oliveira', channel: 'Vendas', stage: 'TESTE', preview: 'Já instalei aqui, está funcionando!', time: 'há 5 min', ai_paused: false },
  { id: '3', name: 'Pedro Santos', channel: 'Vendas', stage: 'LEAD', preview: 'Oi! Queria conhecer os planos.', time: 'há 12 min', ai_paused: false },
  { id: '4', name: 'Ana Ferreira', channel: 'Vendas', stage: 'LINK', preview: 'Pode mandar o link do Pix 😊', time: 'há 18 min', ai_paused: false },
  { id: '5', name: 'Rafael Lima', channel: 'Suporte', stage: 'SOS AJUDA', preview: 'O aplicativo não abriu na TV.', time: 'há 23 min', ai_paused: true },
];
export const demoClients: Client[] = [
  { id: '1', name: 'Mariana Costa', phone: '(11) 99982-3041', app: 'WATCH HUB', status: 'Ativo' },
  { id: '2', name: 'Lucas Oliveira', phone: '(21) 99843-1022', app: 'HD PLAYER', status: 'Em teste' },
  { id: '3', name: 'Pedro Santos', phone: '(31) 99713-2828', app: 'MAXPLAYER', status: 'Ativo' },
  { id: '4', name: 'Ana Ferreira', phone: '(11) 99811-2391', app: 'WATCH HUB', status: 'Ativo' },
];
export const apps = [{ name: 'WATCH HUB', short: 'W', count: 48 }, { name: 'HD PLAYER', short: 'HD', count: 27 }, { name: 'MAXPLAYER', short: 'M', count: 14 }, { name: 'LOBO', short: 'L', count: 7 }, { name: 'PLAYER MASTER', short: 'P', count: 4 }];
export const money = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
export const initials = (name: string) => name.split(' ').slice(0, 2).map(part => part[0]).join('');
export const periodValues = { Hoje: { sales: 389.90, leads: 24, tests: 18, funnel: 8, renewals: 5 }, Ontem: { sales: 299.90, leads: 20, tests: 15, funnel: 6, renewals: 4 }, Semana: { sales: 1849.40, leads: 132, tests: 94, funnel: 42, renewals: 21 }, '7d': { sales: 1849.40, leads: 132, tests: 94, funnel: 42, renewals: 21 }, '14d': { sales: 3489.80, leads: 251, tests: 184, funnel: 82, renewals: 40 }, Mês: { sales: 6249.60, leads: 480, tests: 340, funnel: 156, renewals: 78 } };
export type Period = keyof typeof periodValues;