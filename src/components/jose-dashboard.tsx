import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import {
  Trophy,
  ArrowUpRight,
  Users,
  FlaskConical,
  TrendingUp,
  RefreshCw,
  Coins,
  Check,
  ShoppingBag,
  MessageCircle,
  CircleCheck,
  Sparkles,
  Clock,
  AlertTriangle,
  Bell,
} from 'lucide-react';
import { PageHeading, PeriodTabs, WalletPanel, ConversationRow } from './jose-common';
import { useJose } from './jose-provider';
import { JoseMark } from './jose-brand';
import { apps, periodValues, money, type Period } from '@/lib/jose-data';
import { getNatvStatus } from '@/lib/natv.functions';

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'https://bot-streaming-jose-api.celuyv.easypanel.host';

interface TrialInfo {
  active: boolean;
  used: boolean;
  remainingSeconds: number;
  startedAt: string | null;
  expiresAt: string | null;
}

function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

function TrialStatusBanner({
  trial,
  isVip,
  walletBalance,
}: {
  trial?: TrialInfo | null;
  isVip?: boolean;
  walletBalance: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!trial?.active) return 0;
    if (trial.expiresAt) {
      return Math.max(0, Math.floor((new Date(trial.expiresAt).getTime() - Date.now()) / 1000));
    }
    return trial.remainingSeconds || 0;
  });

  useEffect(() => {
    if (!trial?.active) {
      setSecondsLeft(0);
      return;
    }

    const computeRemaining = () => {
      if (trial.expiresAt) {
        return Math.max(0, Math.floor((new Date(trial.expiresAt).getTime() - Date.now()) / 1000));
      }
      return Math.max(0, trial.remainingSeconds || 0);
    };

    setSecondsLeft(computeRemaining());

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (trial.expiresAt) return computeRemaining();
        return Math.max(0, prev - 1);
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [trial?.active, trial?.expiresAt, trial?.remainingSeconds]);

  if (isVip || !trial) return null;

  // 1) Período grátis de 24h ativo
  if (trial.active && secondsLeft > 0) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '14px 16px',
          borderColor: 'rgba(16, 185, 129, 0.35)',
          background: 'linear-gradient(to right, rgba(16, 185, 129, 0.08), transparent)',
        }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
            <Clock size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Teste Grátis de 24h Ativo
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Atendimento e testes liberados sem descontar da Carteira José (R$ 0,00).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-amber-500/30 bg-black/40 px-3 py-1.5 sm:self-auto">
          <span className="text-[11px] text-muted-foreground">Restam</span>
          <span className="font-mono text-sm font-bold tabular-nums text-amber-400">
            {formatHMS(secondsLeft)}
          </span>
        </div>
      </section>
    );
  }

  // 2) Período grátis encerrado e sem saldo na carteira
  if (trial.used && walletBalance <= 0) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '14px 16px',
          borderColor: 'rgba(245, 158, 11, 0.4)',
          background: 'linear-gradient(to right, rgba(245, 158, 11, 0.08), transparent)',
        }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-amber-500/15 p-2 text-amber-400">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-amber-400">
              Seu teste grátis de 24h encerrou
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Adicione saldo na Carteira José abaixo para manter o atendimento automático ativo.
            </p>
          </div>
        </div>
      </section>
    );
  }

  // 3) Novo revendedor que ainda não conectou o WhatsApp
  if (!trial.used) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '12px 16px',
          borderColor: 'rgba(245, 158, 11, 0.25)',
        }}
      >
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Clock size={15} className="shrink-0 text-amber-400" />
          <span>
            Você tem <strong className="text-amber-400">24h grátis</strong> liberadas assim que conectar seu WhatsApp.
          </span>
        </div>
        <Link
          to="/canais"
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-emerald-500 hover:underline sm:self-auto"
        >
          Conectar WhatsApp <ArrowUpRight size={13} />
        </Link>
      </section>
    );
  }

  return null;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function PushNotificationBanner({ token }: { token?: string | null }) {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      return;
    }
    setSupported(true);

    navigator.serviceWorker
      .getRegistration('/sw.js')
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => {
        if (sub) setSubscribed(true);
      })
      .catch(() => {});
  }, []);

  if (!supported || !token) return null;

  async function handleEnablePush() {
    setLoading(true);
    setFeedback(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setFeedback('Permissão negada no aparelho. Ative nas configurações do navegador/app.');
        return;
      }

      const keyRes = await fetch(`${API_BASE}/api/push/vapid-public-key`);
      const keyData = await keyRes.json().catch(() => ({}));
      if (!keyData?.enabled || !keyData?.publicKey) {
        setFeedback('Notificações ainda não configuradas no servidor (VAPID).');
        return;
      }

      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
        });
      }

      const saveRes = await fetch(`${API_BASE}/api/push/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      if (!saveRes.ok) {
        setFeedback('Não foi possível salvar este aparelho. Tente novamente.');
        return;
      }

      setSubscribed(true);
      setFeedback('Ativado! Você receberá o resumo a cada 2h (24h/dia).');

      // Dispara uma notificação de teste na hora para o revendedor confirmar
      await fetch(`${API_BASE}/api/push/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    } catch {
      setFeedback('No iPhone, instale o app na Tela de Início para ativar notificações.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDisablePush() {
    setLoading(true);
    setFeedback(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const sub = await reg?.pushManager.getSubscription();
      const endpoint = sub?.endpoint || '';
      if (sub) await sub.unsubscribe();

      await fetch(`${API_BASE}/api/push/unsubscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ endpoint }),
      });

      setSubscribed(false);
      setFeedback('Notificações desativadas neste aparelho.');
    } catch {
      setFeedback('Erro ao desativar notificações.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      style={{
        padding: '12px 16px',
        borderColor: subscribed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.25)',
      }}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`mt-0.5 rounded-lg p-1.5 ${
            subscribed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          <Bell size={15} />
        </div>
        <div>
          <div className="text-xs font-semibold">
            {subscribed ? 'Resumo a cada 2h ativado' : 'Receba o resumo do José com o app fechado'}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {feedback ||
              (subscribed
                ? 'Você será avisado a cada 2h (24h/dia) quando houver conversas, testes ou vendas.'
                : 'Ative as notificações para saber quantas conversas, testes e vendas rolaram enquanto esteve fora.')}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={subscribed ? handleDisablePush : handleEnablePush}
        className={`self-start rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:self-auto ${
          subscribed
            ? 'border border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800'
            : 'bg-amber-400 text-black hover:brightness-110'
        }`}
      >
        {loading ? 'Aguarde...' : subscribed ? 'Desativar' : 'Ativar notificações'}
      </button>
    </section>
  );
}

export function JoseDashboard() {
  const [period, setPeriod] = useState<Period>('Hoje');
  const { demo, user, account, token, conversations, clients } = useJose();
  const stats = periodValues[period];

  const natvCall = useServerFn(getNatvStatus);
  const natv = useQuery({
    queryKey: ['natv', user?.id],
    enabled: !!user && !token,
    queryFn: () => natvCall(),
    staleTime: 300000,
  });

  // Sincroniza créditos NATV, saldo da carteira e status exato do Trial de 24h
  const syncCreditsQuery = useQuery({
    queryKey: ['reseller-sync-credits', token],
    enabled: Boolean(token) && !demo,
    staleTime: 180000,
    refetchInterval: 300000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reseller/sync-credits`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      return res.json() as Promise<{
        natv_credits: number;
        credits: number;
        wallet_balance: number;
        trial?: TrialInfo;
      }>;
    },
  });

  const apiPeriod = (() => {
    const p = String(period || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (p.includes('ontem')) return 'yesterday';
    if (p.includes('7')) return '7d';
    if (p.includes('30') || p.includes('mes')) return '30d';
    if (p.includes('tudo') || p.includes('total') || p.includes('geral')) return 'all';
    return 'today';
  })();

  // Busca as estatísticas reais do backend (/api/leads/stats?period=...)
  const leadStatsQuery = useQuery({
    queryKey: ['leads-stats', token, apiPeriod],
    enabled: Boolean(token) && !demo,
    refetchInterval: 30000,
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE}/api/leads/stats?period=${encodeURIComponent(apiPeriod)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) return null;
      return res.json() as Promise<{
        conversations_today: number;
        tests_today: number;
        sales_today: number;
        conversion_rate: number;
      }>;
    },
  });

  const liveStats = leadStatsQuery.data;

  const accountAny = account as Record<string, any> | null | undefined;
  const userAny = user as Record<string, any> | null | undefined;

  const trialInfo: TrialInfo | null =
    syncCreditsQuery.data?.trial ?? accountAny?.trial ?? userAny?.trial ?? null;
  const isVip = Boolean(accountAny?.is_vip ?? userAny?.is_vip);
  const currentWalletBalance = Number(
    syncCreditsQuery.data?.wallet_balance ?? accountAny?.wallet_balance ?? 0
  );

  const natvData = account
    ? {
        credits: syncCreditsQuery.data?.natv_credits ?? account.natv_credits,
        activeClients: clients.filter((client) => client.status === 'Ativo').length,
      }
    : natv.data?.connected
      ? natv.data
      : null;

  const leadsCount = demo ? stats.leads : (liveStats?.conversations_today ?? 0);
  const testsCount = demo ? stats.tests : (liveStats?.tests_today ?? 0);
  const salesCount = demo ? stats.funnel : (liveStats?.sales_today ?? 0);
  const renewalsCount = demo ? stats.renewals : 0;

  const convLeads =
    leadsCount > 0 ? `${((salesCount / leadsCount) * 100).toFixed(1).replace('.', ',')}%` : '0%';
  const convTests =
    testsCount > 0 ? `${((salesCount / testsCount) * 100).toFixed(1).replace('.', ',')}%` : '0%';

  const metrics = [
    { label: 'LEADS', value: leadsCount },
    { label: 'TESTES', value: testsCount },
    { label: 'VENDAS DO FUNIL', value: salesCount },
    { label: 'RENOVAÇÕES', value: renewalsCount },
    { label: 'CONV. LEADS', value: convLeads },
    { label: 'CONV. TESTES', value: convTests },
  ];

  const base = [
    {
      label: 'CLIENTES ATIVOS',
      value: demo ? 128 : (natvData?.activeClients ?? clients.filter((client) => client.status === 'Ativo').length),
      icon: Users,
      trend: '+12',
    },
    { label: `TESTES (${period.toUpperCase()})`, value: demo ? 6 : testsCount, icon: FlaskConical, trend: 'agora' },
    { label: `VENDAS (${period.toUpperCase()})`, value: demo ? 42 : salesCount, icon: TrendingUp, trend: '+18%' },
    { label: 'RENOVAÇÕES NO MÊS', value: demo ? 31 : renewalsCount, icon: RefreshCw, trend: '+8%' },
  ];

  const periodLower = period.toLowerCase();

  return (
    <>
      <PageHeading
        title="Seu negócio, no próximo nível."
        subtitle="Enquanto o José atende, você acompanha o que importa."
      />
      {!demo && (
        <>
          <TrialStatusBanner
            trial={trialInfo}
            isVip={isVip}
            walletBalance={currentWalletBalance}
          />
          <PushNotificationBanner token={token} />
        </>
      )}
      <PeriodTabs value={period} onChange={setPeriod} />
      <div className="dashboard-grid">
        <div className="dashboard-primary">
          <div className="top-metrics">
            <WalletPanel />
            <section className="panel score-panel">
              <div className="panel-title">
                <Trophy size={17} />
                Seu Placar <span className="text-muted-foreground font-normal">· {period}</span>
              </div>
              <div className="score-caption">
                <div>
                  <div className="sales-value">{money(demo ? stats.sales : salesCount * 29.9)}</div>
                  <small>VENDIDO NO PERÍODO</small>
                </div>
                {demo && (
                  <span className="trend-badge">
                    <TrendingUp size={10} />
                    +30%
                  </span>
                )}
              </div>
              <div className="score-grid">
                {metrics.map((metric) => (
                  <div className="score-stat" key={metric.label}>
                    <strong>{metric.value}</strong>
                    <span>{metric.label}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section>
            <div className="section-heading">
              <h2>Sua base</h2>
              <span>Uma operação que não para.</span>
            </div>
            <div className="base-grid">
              {base.map(({ label, value, icon: Icon, trend }) => (
                <div className="panel base-card" key={label}>
                  <Icon />
                  {demo && <span className="mini-trend">{trend}</span>}
                  <strong>{value}</strong>
                  <label>{label}</label>
                </div>
              ))}
              <div className="panel base-card credit-card">
                <div>
                  <Coins />
                  <strong>
                    {demo ? '184' : (natvData?.credits ?? '—')}
                    <span className="text-muted-foreground text-sm font-normal"> créditos</span>
                  </strong>
                  <label>SALDO DO PAINEL NATV</label>
                </div>
                <div className="credit-details">
                  <span>
                    <Check size={10} />
                    {demo ? 'Painel demonstrativo' : natvData ? 'Painel conectado' : 'Não conectado'}
                  </span>
                  <small>
                    <Link to="/canais">
                      Ver painel <ArrowUpRight size={10} className="inline" />
                    </Link>
                  </small>
                </div>
              </div>
            </div>
          </section>

          <section className="panel apps-panel">
            <div className="section-heading">
              <h2>Apps escolhidos</h2>
              <Link to="/apps">
                Ver todos
                <ArrowUpRight size={12} />
              </Link>
            </div>
            <p className="panel-subtitle">Os favoritos dos seus clientes neste mês.</p>
            {apps.map((app) => (
              <div className="app-row" key={app.name}>
                <div className="app-logo">{app.short}</div>
                <div className="app-bar">
                  <span>{app.name}</span>
                  <div className="progress-track">
                    <div className={`progress-fill ${demo ? `app-progress-${app.count}` : ''}`} />
                  </div>
                </div>
                <strong>
                  {demo ? app.count : 0}%<small>dos clientes</small>
                </strong>
              </div>
            ))}
          </section>
        </div>

        <div className="dashboard-secondary">
          {/* ATALHO DIRETO PARA O GESTOR JOSÉ */}
          <section
            className="panel"
            style={{
              padding: '16px',
              background: 'linear-gradient(to right, rgba(16, 185, 129, 0.05), transparent)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                  <Users size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Gestor José</h3>
                  <p className="text-xs text-muted-foreground">Vincular WhatsApp e clientes</p>
                </div>
              </div>
              <Link
                to="/operacao/$section"
                params={{ section: 'gestor-jose' }}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500 hover:underline"
              >
                Abrir <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>

          <section className="panel inbox-panel">
            <div className="section-heading">
              <h2>
                Conversas ao vivo<span className="count-chip">{conversations.length}</span>
              </h2>
              <Link to="/conversas">
                <ArrowUpRight size={15} />
              </Link>
            </div>
            <p className="panel-subtitle">Cada conversa, uma oportunidade.</p>
            <div className="inbox-list">
              {conversations.slice(0, 4).map((conversation) => (
                <ConversationRow key={conversation.id} conversation={conversation} compact />
              ))}
              {conversations.length === 0 && (
                <div className="empty-state">
                  <MessageCircle size={25} />
                  <p>Suas próximas conversas aparecem aqui.</p>
                </div>
              )}
            </div>
          </section>

          <section className="panel activity-panel">
            <div className="section-heading">
              <h2>Aconteceu por aqui</h2>
              <Sparkles size={14} className="text-muted-foreground" />
            </div>
            {demo ? (
              [
                {
                  title: 'Mais uma venda na conta!',
                  detail: 'Plano mensal · Lucas Oliveira',
                  time: 'há 5 minutos',
                  icon: ShoppingBag,
                },
                {
                  title: 'Cliente renovado, tranquilidade em dia.',
                  detail: 'Renovação · Ana Ferreira',
                  time: 'há 18 minutos',
                  icon: RefreshCw,
                },
                {
                  title: 'Um novo teste começou.',
                  detail: 'WATCH HUB · Pedro Santos',
                  time: 'há 32 minutos',
                  icon: FlaskConical,
                },
              ].map((item) => (
                <div className="activity-row" key={item.title}>
                  <span className="activity-icon">
                    <item.icon />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.detail}</p>
                    <time>{item.time}</time>
                  </div>
                </div>
              ))
            ) : (
              <p className="panel-subtitle">
                {testsCount > 0 || salesCount > 0
                  ? `${testsCount} teste(s) e ${salesCount} venda(s) registrados (${periodLower}).`
                  : `Nenhuma atividade registrada (${periodLower}).`}
              </p>
            )}
          </section>

          <div className="jose-note">
            <JoseMark small />
            <div>
              <strong>{demo || natvData ? 'José cuidando do seu tempo.' : 'Tudo começa com uma conexão.'}</strong>
              <p>
                {demo
                  ? '18 testes atendidos. Mais tempo para você fazer o negócio crescer.'
                  : natvData
                    ? `${testsCount} teste(s) atendidos (${periodLower}). Mais tempo para você fazer o negócio crescer.`
                    : 'Conecte seu painel NATV e seu WhatsApp para começar.'}
              </p>
            </div>
            <CircleCheck size={18} className="text-success" />
          </div>
        </div>
      </div>
    </>
  );
}
