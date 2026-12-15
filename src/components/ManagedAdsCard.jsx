import { useEffect, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const QUICK_BUDGETS = [20, 30, 50, 100];

export default function ManagedAdsCard({ botLabel = 'José', apiBaseUrl = API_URL }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [status, setStatus] = useState('INACTIVE'); // ACTIVE | PAUSED | PAUSED_NO_BALANCE | INACTIVE
  const [adsWhatsapp, setAdsWhatsapp] = useState('');
  const [dailyBudget, setDailyBudget] = useState('30');
  const [bridgeUrl, setBridgeUrl] = useState('');
  const [todaySpend, setTodaySpend] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [copied, setCopied] = useState(false);

  const token = localStorage.getItem('token') || '';

  async function loadManagedAds() {
    setLoading(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/ads/managed`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar Ads.');

      const c = data.campaign || data;
      setStatus(String(c.status || 'INACTIVE').toUpperCase());
      setAdsWhatsapp(c.ads_whatsapp || data.ads_whatsapp || '');
      setDailyBudget(String(c.daily_budget || 30));
      setBridgeUrl(c.bridge_url || data.bridge_url || '');
      setTodaySpend(Number(c.today_spend || c.last_billed_spend || 0));
      if (data.wallet_balance !== undefined) {
        setWalletBalance(Number(data.wallet_balance || 0));
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadManagedAds();
  }, []);

  async function handleStart() {
    const cleanPhone = adsWhatsapp.replace(/\D/g, '');
    const budgetNum = Number(String(dailyBudget).replace(',', '.'));

    if (cleanPhone.length < 10) {
      return setFeedback({
        type: 'error',
        text: 'Informe o WhatsApp de vendas com DDD (ex: 51999999999).',
      });
    }
    if (!Number.isFinite(budgetNum) || budgetNum < 10) {
      return setFeedback({
        type: 'error',
        text: 'O orçamento diário mínimo é R$ 10,00.',
      });
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/ads/managed/start`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ads_whatsapp: cleanPhone,
          daily_budget: budgetNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível ativar o anúncio.');

      setFeedback({
        type: 'success',
        text: data.message || `Ads do ${botLabel} ativado com sucesso!`,
      });
      await loadManagedAds();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handlePause() {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/ads/managed/pause`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível pausar o anúncio.');

      setFeedback({
        type: 'success',
        text: data.message || 'Anúncio pausado na Meta.',
      });
      await loadManagedAds();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  function copyBridgeLink() {
    if (!bridgeUrl) return;
    navigator.clipboard.writeText(bridgeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const isActive = status === 'ACTIVE';
  const badgeMap = {
    ACTIVE: { label: 'Rodando', cls: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' },
    PAUSED: { label: 'Pausado', cls: 'bg-zinc-700/40 text-zinc-300 border-zinc-600' },
    PAUSED_NO_BALANCE: {
      label: 'Pausado (Sem saldo)',
      cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    },
    INACTIVE: { label: 'Desativado', cls: 'bg-zinc-800 text-zinc-400 border-zinc-700' },
  };
  const badge = badgeMap[status] || badgeMap.INACTIVE;

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#131a22] p-5 text-sm text-zinc-400">
        Carregando Ads do {botLabel}...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-[#131a22] p-5 text-zinc-100 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white">🚀 Ads do {botLabel}</h3>
          <p className="text-xs text-zinc-400">
            Tráfego pronto rodando na nossa estrutura. O consumo (gasto + 15%) sai direto da sua carteira.
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}>
          {badge.label}
        </span>
      </div>

      {/* Resumo rápido */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#0b0f14] p-3 border border-white/5">
          <div className="text-[11px] text-zinc-400">Saldo na Carteira</div>
          <div className="text-lg font-bold text-emerald-400">
            R$ {walletBalance.toFixed(2).replace('.', ',')}
          </div>
        </div>
        <div className="rounded-xl bg-[#0b0f14] p-3 border border-white/5">
          <div className="text-[11px] text-zinc-400">Gasto Hoje (Meta)</div>
          <div className="text-lg font-bold text-white">
            R$ {todaySpend.toFixed(2).replace('.', ',')}
          </div>
        </div>
      </div>

      {/* WhatsApp de vendas */}
      <div className="space-y-1">
        <label className="block text-xs font-medium text-zinc-300">
          WhatsApp de Vendas (mesmo número conectado no {botLabel})
        </label>
        <input
          type="tel"
          value={adsWhatsapp}
          onChange={(e) => setAdsWhatsapp(e.target.value)}
          placeholder="Ex: 5551999999999"
          className="w-full rounded-xl border border-white/10 bg-[#0b0f14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
        />
      </div>

      {/* Orçamento diário */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-300">
          Orçamento diário (R$)
        </label>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_BUDGETS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setDailyBudget(String(val))}
              className={`rounded-xl border py-2 text-xs font-semibold transition ${
                Number(dailyBudget) === val
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-[#0b0f14] text-zinc-300 hover:border-white/25'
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
          className="w-full rounded-xl border border-white/10 bg-[#0b0f14] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
        />
        <p className="text-[11px] text-zinc-400">
          Para ativar, mantenha o valor do orçamento + R$ 10,00 de reserva na carteira para o {botLabel} continuar respondendo os leads.
        </p>
      </div>

      {/* Link da Página Ponte */}
      {bridgeUrl && (
        <div className="rounded-xl border border-white/10 bg-[#0b0f14] p-3">
          <div className="mb-1 text-[11px] text-zinc-400">Link da sua Página Ponte</div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-zinc-200">{bridgeUrl}</span>
            <button
              type="button"
              onClick={copyBridgeLink}
              className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20"
            >
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          </div>
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-red-500/40 bg-red-500/15 text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Botões de ação */}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={handleStart}
          className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-emerald-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {saving ? 'Processando...' : isActive ? 'Atualizar Orçamento' : `Ativar Ads do ${botLabel}`}
        </button>

        {isActive && (
          <button
            type="button"
            disabled={saving}
            onClick={handlePause}
            className="rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/25 disabled:opacity-50"
          >
            Pausar
          </button>
        )}
      </div>
    </div>
  );
}