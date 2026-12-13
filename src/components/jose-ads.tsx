import React, { useEffect, useState } from 'react';

const API_URL = (
  import.meta.env?.VITE_API_URL ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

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
    void loadConfig();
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
    return <div className="p-6 text-sm text-slate-500">A carregar configurações de Meta Ads...</div>;
  }

  const hasPixelCredentials = Boolean(form.pixel_id && (form.has_capi_token || form.capi_token));
  const inputClass =
    'w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-2xl mx-auto p-2 sm:p-4 text-slate-900">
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
  );
}