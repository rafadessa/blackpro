import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Zap, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useJose } from './jose-provider';
import { PageHeading } from './jose-common';

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'https://bot-streaming-jose-api.celuyv.easypanel.host';

type CatalogItem = {
  id: string;
  name: string;
  price: number;
  fields: ('email' | 'mac' | 'device_key')[];
};

type ActivationOrder = {
  id: number;
  app_name: string;
  mac_address?: string;
  device_key?: string;
  account_email?: string;
  price: string;
  status: 'PENDENTE' | 'CONCLUIDO' | 'RECUSADO';
  created_at: string;
};

export function JoseActivations() {
  const { token } = useJose();
  const qc = useQueryClient();

  const [selectedAppId, setSelectedAppId] = useState('vu_player');
  const [mac, setMac] = useState('');
  const [deviceKey, setDeviceKey] = useState('');
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const catalogQuery = useQuery({
    queryKey: ['activations-catalog', token],
    enabled: Boolean(token),
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/activations/catalog`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erro ao carregar catálogo');
      return (await res.json()) as { catalog: CatalogItem[] };
    },
  });

  const historyQuery = useQuery({
    queryKey: ['activations-history', token],
    enabled: Boolean(token),
    refetchInterval: 15000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/activations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erro ao carregar histórico');
      return (await res.json()) as { activations: ActivationOrder[] };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API_BASE}/api/activations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          app_id: selectedAppId,
          mac_address: mac,
          device_key: deviceKey,
          account_email: email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao solicitar ativação');
      return data;
    },
    onSuccess: () => {
      setMac('');
      setDeviceKey('');
      setEmail('');
      setFeedback({ type: 'ok', text: 'Pedido enviado para a fila! O suporte já foi avisado no WhatsApp.' });
      qc.invalidateQueries({ queryKey: ['activations-history'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'err', text: err.message });
    },
  });

  const catalog = catalogQuery.data?.catalog || [];
  const selectedApp = catalog.find((a) => a.id === selectedAppId) || catalog[0];
  const history = historyQuery.data?.activations || [];

  return (
    <>
      <PageHeading
        title="Ativação de Aplicativos"
        subtitle="Solicite ativações usando o saldo da sua Carteira José."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="panel space-y-4" style={{ padding: '20px' }}>
          <div className="flex items-center gap-2 font-semibold">
            <Zap size={18} className="text-emerald-500" />
            <span>Nova Ativação</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {catalog.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  setSelectedAppId(app.id);
                  setFeedback(null);
                }}
                className={`p-3 rounded-lg border text-left transition ${
                  selectedApp?.id === app.id
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-border hover:border-emerald-500/40'
                }`}
              >
                <div className="font-medium text-sm">{app.name}</div>
                <div className="text-xs text-muted-foreground">
                  R$ {app.price.toFixed(2).replace('.', ',')}
                </div>
              </button>
            ))}
          </div>

          {selectedApp && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setFeedback(null);
                createMutation.mutate();
              }}
            >
              {selectedApp.fields.includes('email') && (
                <div>
                  <label className="block text-xs mb-1 text-muted-foreground">E-mail da conta Clouddy</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              )}

              {selectedApp.fields.includes('mac') && (
                <div>
                  <label className="block text-xs mb-1 text-muted-foreground">MAC Address</label>
                  <input
                    type="text"
                    required
                    value={mac}
                    onChange={(e) => setMac(e.target.value)}
                    placeholder="aa:bb:cc:dd:ee:ff"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              )}

              {selectedApp.fields.includes('device_key') && (
                <div>
                  <label className="block text-xs mb-1 text-muted-foreground">Device Key</label>
                  <input
                    type="text"
                    required
                    value={deviceKey}
                    onChange={(e) => setDeviceKey(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              )}

              {feedback && (
                <div
                  className={`text-xs p-2.5 rounded-lg ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-red-500/10 text-red-500'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm disabled:opacity-50"
              >
                {createMutation.isPending
                  ? 'Enviando pedido...'
                  : `Solicitar Ativação · R$ ${selectedApp.price.toFixed(2).replace('.', ',')}`}
              </button>
            </form>
          )}
        </section>

        <section className="panel space-y-3" style={{ padding: '20px' }}>
          <div className="font-semibold text-sm">Fila e Histórico</div>
          {history.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhuma ativação solicitada ainda.</p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-border flex items-center justify-between gap-2"
                >
                  <div className="text-xs space-y-0.5">
                    <div className="font-semibold text-sm">
                      #{item.id} · {item.app_name}
                    </div>
                    <div className="text-muted-foreground">
                      {item.account_email || item.mac_address}
                      {item.device_key ? ` · Key: ${item.device_key}` : ''}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium">
                    {item.status === 'CONCLUIDO' && <CheckCircle2 size={14} className="text-emerald-500" />}
                    {item.status === 'PENDENTE' && <Clock size={14} className="text-amber-500" />}
                    {item.status === 'RECUSADO' && <XCircle size={14} className="text-red-500" />}
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
