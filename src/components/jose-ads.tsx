import React, { useEffect, useState } from 'react';

const API_URL = (
  import.meta.env?.VITE_API_URL ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

const QUICK_BUDGETS = [20, 30, 50, 100];

interface AdsConfigForm {
  enabled: boolean;
  pixel_id: string;
  capi_token: string;
  has_capi_token: boolean;
  capi_token_preview: string;
  test_event_code: string;
  ad_account_id: string;
  traffic_manager_name: string;
  traffic_manager_whatsapp: string;
  events: {
    lead: boolean;
    trial: boolean;
    purchase: boolean;
  };
}

interface JoseAdsProps {
  token?: string;
  botLabel?: string;
}

export function JoseAds({ token, botLabel = 'Sérgio' }: JoseAdsProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pushingBuyers, setPushingBuyers] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Estados do Ads do Sérgio (Tráfego gerenciado na carteira)
  const [managedLoading, setManagedLoading] = useState(true);
  const [managedSaving, setManagedSaving] = useState(false);
  const [syncingSpend, setSyncingSpend] = useState(false);
  const [managedFeedback, setManagedFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [managedStatus, setManagedStatus] = useState<string>('INACTIVE');
  const [adsWhatsapp, setAdsWhatsapp] = useState<string>('');
  const [dailyBudget, setDailyBudget] = useState<string>('30');
  const [bridgeUrl, setBridgeUrl] = useState<string>('');
  const [todaySpend, setTodaySpend] = useState<number>(0);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [isUnlimited, setIsUnlimited] = useState<boolean>(false);
  const [visitsToday, setVisitsToday] = useState<number>(0);
  const [visitsMobile, setVisitsMobile] = useState<number>(0);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const [form, setForm] = useState<AdsConfigForm>({
    enabled: false,
    pixel_id: '',
    capi_token: '',
    has_capi_token: false,
    capi_token_preview: '',
    test_event_code: '',
    ad_account_id: '',
    traffic_manager_name: '',
    traffic_manager_whatsapp: '',
    events: {
      lead: true,
      trial: true,
      purchase: true,
    },
  });

  const authToken =
    token ||
    localStorage.getItem('token') ||
    localStorage.getItem('jose_token') ||
    localStorage.getItem('sergio_token') ||
    '';

  async function loadManagedAds(forceSync = false) {
    if (forceSync) setSyncingSpend(true);
    else setManagedLoading(true);

    try {
      const qs = forceSync ? '?force=1' : '';
      const res = await fetch(`${API_URL}/api/ads/managed${qs}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        const c = data.campaign || data;
        setManagedStatus(String(c.status || 'INACTIVE').toUpperCase());
        setAdsWhatsapp(c.ads_whatsapp || data.ads_whatsapp || '');
        setDailyBudget(String(c.daily_budget || 30));
        setBridgeUrl(c.bridge_url || data.bridge_url || '');
        setTodaySpend(Number(c.today_spend ?? c.last_billed_spend ?? 0));
        setLastSyncAt(c.last_sync_at || data.last_sync_at || null);
        setLastSyncError(c.last_sync_error || data.last_sync_error || null);
        if (data.wallet_balance !== undefined) {
          setWalletBalance(Number(data.wallet_balance || 0));
        }
        // Chave VIP: a API sinaliza uso ilimitado (sem cobrança e sem pausa por saldo)
        setIsUnlimited(Boolean(c.unlimited ?? data.unlimited ?? c.is_vip ?? data.is_vip));
        // Visitas à página ponte hoje (quantas pessoas chegaram a abrir o link do anúncio)
        setVisitsToday(Number(c.bridge_visits_today ?? data.bridge_visits_today ?? 0));
        setVisitsMobile(Number(c.bridge_visits_mobile_today ?? data.bridge_visits_mobile_today ?? 0));
      }
    } catch {
      // Silencioso caso o backend ainda não tenha sido atualizado
    } finally {
      setManagedLoading(false);
      setSyncingSpend(false);
    }
  }

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch(`${API_URL}/api/ads/config`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await res.json();
        if (res.ok && data.config) {
          setForm((prev) => ({
            ...prev,
            ...data.config,
            capi_token: '',
            events: {
              lead: data.config.events?.lead !== false,
              trial: data.config.events?.trial !== false,
              purchase: data.config.events?.purchase !== false,
            },
          }));
        }
      } catch {
        setFeedback({ type: 'error', text: 'Erro ao carregar configurações de ADS.' });
      } finally {
        setLoading(false);
      }
    }
    void loadConfig();
    void loadManagedAds(false);
  }, [authToken]);

  async function handleStartManaged() {
    const cleanPhone = adsWhatsapp.replace(/\D/g, '');
    const budgetNum = Number(String(dailyBudget).replace(',', '.'));

    if (cleanPhone.length < 10) {
      return setManagedFeedback({
        type: 'error',
        text: 'Informe o WhatsApp de vendas com DDD (ex: 5551999999999).',
      });
    }
    if (!Number.isFinite(budgetNum) || budgetNum < 10) {
      return setManagedFeedback({
        type: 'error',
        text: 'O orçamento diário mínimo é R$ 10,00.',
      });
    }

    setManagedSaving(true);
    setManagedFeedback(null);
    try {
      const res = await fetch(`${API_URL}/api/ads/managed/start`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ads_whatsapp: cleanPhone,
          daily_budget: budgetNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setManagedFeedback({ type: 'error', text: data.error || 'Não foi possível ativar o anúncio.' });
      } else {
        setManagedFeedback({
          type: 'success',
          text: data.message || `Ads do ${botLabel} ativado com sucesso!`,
        });
        await loadManagedAds(false);
      }
    } catch {
      setManagedFeedback({ type: 'error', text: 'Erro de conexão ao ativar anúncio.' });
    } finally {
      setManagedSaving(false);
    }
  }

  async function handlePauseManaged() {
    setManagedSaving(true);
    setManagedFeedback(null);
    try {
      const res = await fetch(`${API_URL}/api/ads/managed/pause`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setManagedFeedback({ type: 'error', text: data.error || 'Não foi possível pausar o anúncio.' });
      } else {
        setManagedFeedback({ type: 'success', text: data.message || 'Anúncio pausado na Meta.' });
        await loadManagedAds(false);
      }
    } catch {
      setManagedFeedback({ type: 'error', text: 'Erro de conexão ao pausar anúncio.' });
    } finally {
      setManagedSaving(false);
    }
  }

  function handleCopyBridge() {
    if (!bridgeUrl) return;
    void navigator.clipboard.writeText(bridgeUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        enabled: form.enabled,
        pixel_id: form.pixel_id,
        test_event_code: form.test_event_code,
        ad_account_id: form.ad_account_id,
        traffic_manager_name: form.traffic_manager_name,
        traffic_manager_whatsapp: form.traffic_manager_whatsapp,
        events: form.events,
        ...(form.capi_token.trim() ? { capi_token: form.capi_token.trim() } : {}),
      };

      const res = await fetch(`${API_URL}/api/ads/config`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Erro ao guardar configurações.' });
      } else {
        setForm((prev) => ({ ...prev, ...data.config, capi_token: '' }));
        setFeedback({ type: 'success', text: data.message || 'Configurações guardadas!' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Falha de ligação ao guardar.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleTestEvent() {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_URL}/api/ads/test-event`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ event_name: 'Purchase' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Falha ao enviar evento de teste.' });
      } else {
        setFeedback({ type: 'success', text: data.message || 'Evento Purchase enviado para a Meta!' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Erro de rede ao testar evento.' });
    } finally {
      setTesting(false);
    }
  }

  async function handlePushBuyers() {
    const confirmed = window.confirm(
      'Enviar os números de WhatsApp dos seus clientes ativos como evento Purchase para o Meta Pixel agora?'
    );
    if (!confirmed) return;

    setPushingBuyers(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_URL}/api/ads/push-buyers`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Falha ao enviar base ativa para o Pixel.' });
      } else {
        setFeedback({
          type: 'success',
          text: data.message || `${data.sent} comprador(es) enviado(s) para o Pixel!`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Erro de rede ao enviar compradores.' });
    } finally {
      setPushingBuyers(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">A carregar configurações de Meta Ads...</div>;
  }

  const hasPixelCredentials = Boolean(form.pixel_id && (form.has_capi_token || form.capi_token));
  const isManagedActive = managedStatus === 'ACTIVE';
  const inputClass =
    'w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

  const badgeMap: Record<string, { label: string; cls: string }> = {
    ACTIVE: { label: 'Rodando', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    PAUSED: { label: 'Pausado', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
    PAUSED_NO_BALANCE: {
      label: 'Pausado (Sem saldo)',
      cls: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    INACTIVE: { label: 'Desativado', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
  };
  const badge = badgeMap[managedStatus] || badgeMap.INACTIVE;

  return (
    <div className="space-y-6 max-w-2xl mx-auto p-2 sm:p-4 text-slate-900">
      {/* BLOCO NOVO: ADS DO SÉRGIO (TRÁFEGO GERENCIADO NA CARTEIRA) */}
      <div className="panel rounded-xl p-4 space-y-4 border border-blue-200">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">🚀 Ads do {botLabel}</h2>
            <p className="text-xs text-slate-500">
              {isUnlimited
                ? 'Tráfego pronto rodando na nossa estrutura. Sua chave é ilimitada: o consumo não sai da sua carteira.'
                : 'Tráfego pronto rodando na nossa estrutura. O consumo (gasto + 15%) sai direto da sua carteira.'}
            </p>
          </div>
          <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}>
            {managedLoading ? '...' : badge.label}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-medium text-slate-500">Saldo na Carteira</div>
            <div className="text-base font-bold text-emerald-700">
              {isUnlimited ? 'Ilimitado' : `R$ ${walletBalance.toFixed(2).replace('.', ',')}`}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-slate-500">Gasto Hoje (Meta)</span>
              <button
                type="button"
                disabled={syncingSpend}
                onClick={() => void loadManagedAds(true)}
                className="text-[10px] font-semibold text-blue-600 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {syncingSpend ? 'Sincronizando...' : 'Atualizar'}
              </button>
            </div>
            <div className="text-base font-bold text-slate-900">
              R$ {todaySpend.toFixed(2).replace('.', ',')}
            </div>
            {lastSyncAt && !lastSyncError && (
              <div className="text-[10px] text-slate-400 mt-0.5">
                Sync: {new Date(lastSyncAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </div>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-medium text-slate-500">Visitas na Página Ponte</div>
            <div className="text-base font-bold text-slate-900">{visitsToday}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{visitsMobile} pelo celular</div>
          </div>
        </div>

        {lastSyncError && (
          <div className="p-2.5 rounded-lg text-xs border bg-amber-50 border-amber-300 text-amber-800">
            ⚠️ {lastSyncError}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            WhatsApp de Vendas (mesmo número conectado no {botLabel})
          </label>
          <input
            type="tel"
            placeholder="Ex: 5551999999999"
            value={adsWhatsapp}
            onChange={(e) => setAdsWhatsapp(e.target.value.replace(/\D/g, ''))}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-600">Orçamento diário (R$)</label>
          <div className="grid grid-cols-4 gap-2">
            {QUICK_BUDGETS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setDailyBudget(String(val))}
                className={`rounded-lg border py-2 text-xs font-semibold transition cursor-pointer ${
                  Number(dailyBudget) === val
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                R$ {val}
              </button>
            ))}
          </div>
          <input
            type="number"
            min="10"
            step="5"
            value={dailyBudget}
            onChange={(e) => setDailyBudget(e.target.value)}
            className={inputClass}
          />
          <p className="text-[11px] text-slate-500">
            {isUnlimited
              ? 'Chave ilimitada: não é necessário saldo na carteira para ativar ou manter a campanha.'
              : `Mantenha o valor do orçamento + R$ 10,00 de reserva na carteira para o ${botLabel} continuar respondendo os leads.`}
          </p>
        </div>

        {bridgeUrl && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="text-[11px] font-medium text-slate-500 mb-1">Link da sua Página Ponte</div>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-slate-800">{bridgeUrl}</span>
              <button
                type="button"
                onClick={handleCopyBridge}
                className="shrink-0 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {copiedLink ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>
        )}

        {managedFeedback && (
          <div
            className={`p-3 rounded-lg text-sm border font-medium ${
              managedFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-rose-50 border-rose-300 text-rose-700'
            }`}
          >
            {managedFeedback.text}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={managedSaving}
            onClick={() => void handleStartManaged()}
            className="brand-button flex-1 rounded-lg px-5 py-2.5 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {managedSaving
              ? 'Processando...'
              : isManagedActive
                ? 'Atualizar Orçamento'
                : `Ativar Ads do ${botLabel}`}
          </button>

          {isManagedActive && (
            <button
              type="button"
              disabled={managedSaving}
              onClick={() => void handlePauseManaged()}
              className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              Pausar
            </button>
          )}
        </div>
      </div>

      {/* FORMULÁRIO ORIGINAL: META PIXEL & CAPI PRÓPRIO */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="panel flex items-center justify-between gap-3 rounded-xl p-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Meta Pixel &amp; API de Conversões (CAPI)</h2>
            <p className="text-xs text-slate-500">
              Envie eventos reais de Lead, Teste e Venda (Pix) direto para o gestor de anúncios.
            </p>
          </div>
          <label className="inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
            />
            <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-blue-600 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
          </label>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-lg text-sm border font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-rose-50 border-rose-300 text-rose-700'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="panel rounded-xl p-4 space-y-4">
          <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">
            1. Credenciais do Pixel (Meta)
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ID do Pixel (Dataset ID)</label>
            <input
              type="text"
              placeholder="Ex: 123456789012345"
              value={form.pixel_id}
              onChange={(e) => setForm({ ...form, pixel_id: e.target.value.replace(/\D/g, '') })}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600">Token da API de Conversões (CAPI)</label>
              {form.has_capi_token && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-200">
                  Token guardado ({form.capi_token_preview})
                </span>
              )}
            </div>
            <input
              type="password"
              placeholder={
                form.has_capi_token
                  ? 'Deixe vazio para manter o token atual'
                  : 'Cole o token gerado no Gestor de Eventos'
              }
              value={form.capi_token}
              onChange={(e) => setForm({ ...form, capi_token: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ID da Conta de Anúncios (opcional)</label>
              <input
                type="text"
                placeholder="Ex: act_123456789"
                value={form.ad_account_id}
                onChange={(e) => setForm({ ...form, ad_account_id: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Código de Evento de Teste (opcional)</label>
              <input
                type="text"
                placeholder="Ex: TEST12345"
                value={form.test_event_code}
                onChange={(e) => setForm({ ...form, test_event_code: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="panel rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">
            2. Eventos Automáticos
          </h3>

          {(
            [
              { key: 'lead', title: 'Lead', desc: 'Dispara quando um novo cliente chama no WhatsApp de vendas.' },
              { key: 'trial', title: 'StartTrial', desc: 'Dispara quando o teste grátis real é gerado no painel.' },
              { key: 'purchase', title: 'Purchase', desc: 'Dispara quando o pagamento Pix do plano é aprovado.' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                <div className="text-xs text-slate-500">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={form.events[item.key]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    events: { ...form.events, [item.key]: e.target.checked },
                  })
                }
                className="mt-1 h-4 w-4 accent-blue-600"
              />
            </label>
          ))}
        </div>

        <div className="panel rounded-xl p-4 space-y-4">
          <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">
            3. Gestor de Tráfego (opcional)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nome do gestor</label>
              <input
                type="text"
                placeholder="Ex: João"
                value={form.traffic_manager_name}
                onChange={(e) => setForm({ ...form, traffic_manager_name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp do gestor</label>
              <input
                type="tel"
                placeholder="Ex: 51999999999"
                value={form.traffic_manager_whatsapp}
                onChange={(e) => setForm({ ...form, traffic_manager_whatsapp: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={testing || !hasPixelCredentials}
              onClick={() => void handleTestEvent()}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              {testing ? 'A testar...' : 'Testar evento'}
            </button>
            <button
              type="button"
              disabled={pushingBuyers || !hasPixelCredentials}
              onClick={() => void handlePushBuyers()}
              className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
            >
              {pushingBuyers ? 'A enviar...' : 'Enviar compradores ativos'}
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="brand-button rounded-lg px-5 py-2.5 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'A guardar...' : 'Guardar configurações'}
          </button>
        </div>
      </form>
    </div>
  );
}