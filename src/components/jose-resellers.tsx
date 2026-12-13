import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, Plus, RefreshCw, Search, Send, Users } from 'lucide-react';
import { useJose } from './jose-provider';

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type SubReseller = {
  id: string;
  username: string;
  credits: number | null;
  active_clients: number;
  total_clients: number;
  status: string;
};

export function JoseResellers() {
  const { token, user, refresh } = useJose();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedSub, setSelectedSub] = useState<SubReseller | null>(null);
  const [amount, setAmount] = useState('5');
  const [newUsername, setNewUsername] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ msg, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const { data, isPending, refetch } = useQuery({
    queryKey: ['subresellers', user?.id],
    enabled: !!token,
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/reseller/subresellers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao carregar revendedores');
      return (json.subresellers ?? []) as SubReseller[];
    },
  });

  const list = (data ?? []).filter((s) =>
    s.username.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub || !token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/reseller/subresellers/credits`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: selectedSub.username, amount: Number(amount) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao enviar créditos');
      notify(json.message || 'Créditos enviados com sucesso!');
      setSelectedSub(null);
      setAmount('5');
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['subresellers', user?.id] });
    } catch (err: any) {
      notify(err.message || 'Erro ao enviar créditos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/reseller/subresellers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: newUsername.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao criar sub-revenda');
      const pass = json.subreseller?.password ? ` | Senha: ${json.subreseller.password}` : '';
      notify(`Sub-revenda ${newUsername.trim()} criada!${pass}`);
      setNewUsername('');
      setShowCreate(false);
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['subresellers', user?.id] });
    } catch (err: any) {
      notify(err.message || 'Erro ao criar sub-revenda', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto p-4 text-slate-900 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 m-0">Revendedores</h1>
          <p className="text-xs text-slate-500 mt-1">
            Seus créditos disponíveis:{' '}
            <strong className="text-blue-600">{user?.natv_credits ?? 0}</strong>
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw size={14} /> Atualizar
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="brand-button inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer"
          >
            <Plus size={14} /> Nova Revenda
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateSub}
          className="panel flex flex-wrap gap-2 p-3.5 rounded-xl"
        >
          <input
            placeholder="Usuário da nova sub-revenda"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="brand-button rounded-lg px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Criando...' : 'Criar (1 crédito)'}
          </button>
        </form>
      )}

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          placeholder="Buscar revendedor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      </div>

      {isPending ? (
        <p className="text-sm text-slate-500">Carregando sub-revendedores...</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum sub-revendedor encontrado.</p>
      ) : (
        <div className="grid gap-2.5">
          {list.map((sub) => (
            <div
              key={sub.id}
              className="panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5"
            >
              <div>
                <div className="font-bold text-sm text-slate-900">{sub.username}</div>
                <div className="flex flex-wrap gap-3.5 mt-1.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Users size={13} className="text-blue-600" />
                    {sub.active_clients} ativos / {sub.total_clients} total
                  </span>
                  {sub.credits !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Coins size={13} className="text-blue-600" />
                      {sub.credits} créditos
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSub(sub)}
                className="brand-button inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Send size={13} /> Enviar Créditos
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSendCredits}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-3"
          >
            <h3 className="m-0 text-base font-bold text-slate-900">
              Enviar créditos para {selectedSub.username}
            </h3>
            <p className="m-0 text-xs text-slate-500">
              Mínimo: 4 créditos (se o revendedor tiver 1 crédito) ou 5 créditos nos demais casos.
            </p>
            <input
              type="number"
              min={4}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="brand-button rounded-lg px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Enviando...' : 'Confirmar envio'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}