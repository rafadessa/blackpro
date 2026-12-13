import React, { useEffect, useState } from 'react';

const API_URL =
  import.meta.env?.VITE_API_URL ||
  'https://bot-streaming-jose-api.celuyv.easypanel.host';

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
}

export function JoseAds({ token }: JoseAdsProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pushingBuyers, setPushingBuyers] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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
    '';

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
    loadConfig();
  }, [authToken]);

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
    return <div className="p-6 text-sm text-zinc-400">A carregar configurações de Meta Ads...</div>;
  }

  const hasPixelCredentials = Boolean(form.pixel_id && (form.has_capi_token || form.capi_token));

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-2xl mx-auto p-4 text-zinc-100">
      <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Meta Pixel &amp; API de Conversões (CAPI)</h2>
          <p className="text-xs text-zinc-400">
            Envie eventos reais de Lead, Teste e Venda (Pix) direto para o gestor de anúncios.
          </p>
        </div>
        <label className="inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          />
          <div className="w-11 h-6 bg-zinc-700 rounded-full peer peer-checked:bg-emerald-500 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
        </label>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
              : 'bg-red-500/10 border-red-500/40 text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
        <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wide">
          1. Credenciais do Pixel (Meta)
        </h3>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">ID do Pixel (Dataset ID)</label>
          <input
            type="text"
            placeholder="Ex: 123456789012345"
            value={form.pixel_id}
            onChange={(e) => setForm({ ...form, pixel_id: e.target.value.replace(/\D/g, '') })}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs text-zinc-400">Token da API de Conversões (CAPI)</label>
            {form.has_capi_token && (
              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Token guardado ({form.capi_token_preview})
              </span>
            )}
          </div>
          <input
            type="password"
            placeholder={form.has_capi_token ? 'Deixe vazio para manter o token atual' : 'Cole o token gerado no Gestor de Eventos'}
            value={form.capi_token}
            onChange={(e) => setForm({ ...form, capi_token: e.target.value })}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">ID da Conta de Anúncios (opcional)</label>
            <input
              type="text"
              placeholder="Ex: act_123456789"
              value={form.ad_account_id}
              onChange={(e) => setForm({ ...form, ad_account_id: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Código de Evento de Teste (opcional)</label>
            <input
              type="text"
              placeholder="Ex: TEST12345"
              value={form.test_event_code}
              onChange={(e) => setForm({ ...form, test_event_code: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wide">
          2. Eventos Automáticos
        </h3>

        {(
          [
            { key: 'lead', title: 'Lead', desc: 'Dispara quando um novo cliente chama no WhatsApp de vendas.' },
            { key: 'trial', title: 'StartTrial', desc: 'Dispara quando o teste grátis real é gerado na NATV.' },
            { key: 'purchase', title: 'Purchase (Venda)', desc: 'Dispara quando o Pix é aprovado, enviando o valor real em R$.' },
          ] as const
        ).map((item) => (
          <label
            key={item.key}
            className="flex items-start gap-3 p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={form.events[item.key]}
              onChange={(e) =>
                setForm({
                  ...form,
                  events: { ...form.events, [item.key]: e.target.checked },
                })
              }
              className="mt-1 accent-emerald-500"
            />
            <div>
              <div className="text-sm font-medium text-white">{item.title}</div>
              <div className="text-xs text-zinc-400">{item.desc}</div>
            </div>
          </label>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wide">
          3. Gestor de Tráfego (Opcional)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nome do Gestor</label>
            <input
              type="text"
              placeholder="Ex: João Tráfego"
              value={form.traffic_manager_name}
              onChange={(e) => setForm({ ...form, traffic_manager_name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">WhatsApp do Gestor</label>
            <input
              type="text"
              placeholder="Ex: 5551999999999"
              value={form.traffic_manager_whatsapp}
              onChange={(e) =>
                setForm({ ...form, traffic_manager_whatsapp: e.target.value.replace(/\D/g, '') })
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-sky-400 uppercase tracking-wide">
          4. Turbinar Pixel (Push Manual)
        </h3>
        <p className="text-xs text-zinc-400">
          Dispara manualmente o evento Purchase para todos os números de WhatsApp dos seus clientes ativos no servidor (só executa quando você clicar).
        </p>
        <button
          type="button"
          disabled={pushingBuyers || !hasPixelCredentials}
          onClick={handlePushBuyers}
          className="w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
        >
          {pushingBuyers ? 'A enviar base ativa...' : 'Enviar Base Ativa para o Pixel (Purchase)'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors"
        >
          {saving ? 'A guardar...' : 'Guardar Configurações'}
        </button>
        <button
          type="button"
          disabled={testing || !hasPixelCredentials}
          onClick={handleTestEvent}
          className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-amber-300 border border-amber-500/30 font-medium py-2.5 px-4 rounded-xl transition-colors"
        >
          {testing ? 'A enviar teste...' : 'Testar Evento Purchase (R$ 29,90)'}
        </button>
      </div>
    </form>
  );
}

export default JoseAds;
