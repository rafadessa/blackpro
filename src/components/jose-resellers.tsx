import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, Plus, RefreshCw, Search, Send, Users } from 'lucide-react';
import { useJose } from './jose-provider';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://bot-streaming-jose-api.celuyv.easypanel.host').replace(/\/$/, '');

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
    <section style={{ padding: '16px', color: '#f4f4f5', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '8px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Revendedores</h1>
          <p style={{ fontSize: '12px', color: '#a1a1aa', margin: '4px 0 0' }}>
            Seus créditos disponíveis: <strong style={{ color: '#eab308' }}>{user?.natv_credits ?? 0}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => void refetch()}
            style={{ background: '#18181b', border: '1px solid #27272a', color: '#f4f4f5', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} /> Atualizar
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            style={{ background: '#eab308', border: 'none', color: '#000', fontWeight: 700, borderRadius: '8px', padding: '8px 12px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={14} /> Nova Revenda
          </button>
        </div>
      </div>

      {feedback && (
        <div style={{ background: feedback.type === 'error' ? '#dc2626' : '#10b981', color: '#fff', padding: '10px 14px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px', fontWeight: 500 }}>
          {feedback.msg}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateSub} style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '14px', marginBottom: '14px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            placeholder="Usuário da nova sub-revenda"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            style={{ flex: 1, minWidth: '180px', background: '#0e0d14', border: '1px solid #27272a', borderRadius: '8px', padding: '10px', color: '#fff', fontSize: '13px' }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{ background: '#eab308', border: 'none', color: '#000', fontWeight: 700, borderRadius: '8px', padding: '10px 16px', fontSize: '13px', cursor: 'pointer' }}
          >
            {loading ? 'Criando...' : 'Criar (1 crédito)'}
          </button>
        </form>
      )}

      <div style={{ position: 'relative', marginBottom: '14px' }}>
        <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#71717a' }} />
        <input
          placeholder="Buscar revendedor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', background: '#18181b', border: '1px solid #27272a', borderRadius: '10px', padding: '10px 12px 10px 36px', color: '#fff', fontSize: '13px' }}
        />
      </div>

      {isPending ? (
        <p style={{ color: '#a1a1aa', fontSize: '13px' }}>Carregando sub-revendedores...</p>
      ) : list.length === 0 ? (
        <p style={{ color: '#a1a1aa', fontSize: '13px' }}>Nenhum sub-revendedor encontrado.</p>
      ) : (
        <div style={{ display: 'grid', gap: '10px' }}>
          {list.map((sub) => (
            <div key={sub.id} style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px', color: '#fff' }}>{sub.username}</div>
                <div style={{ display: 'flex', gap: '14px', marginTop: '6px', fontSize: '12px', color: '#a1a1aa' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={13} color="#eab308" /> {sub.active_clients} ativos / {sub.total_clients} total
                  </span>
                  {sub.credits !== null && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Coins size={13} color="#eab308" /> {sub.credits} créditos
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedSub(sub)}
                style={{ background: '#eab308', border: 'none', color: '#000', fontWeight: 700, borderRadius: '8px', padding: '8px 14px', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Send size={13} /> Enviar Créditos
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedSub && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <form onSubmit={handleSendCredits} style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '14px', padding: '20px', width: '100%', maxWidth: '360px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Enviar créditos para {selectedSub.username}</h3>
            <p style={{ margin: 0, fontSize: '12px', color: '#a1a1aa' }}>
              Mínimo: 4 créditos (se o revendedor tiver 1 crédito) ou 5 créditos nos demais casos.
            </p>
            <input
              type="number"
              min={4}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ background: '#0e0d14', border: '1px solid #27272a', borderRadius: '8px', padding: '10px', color: '#fff', fontSize: '14px' }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setSelectedSub(null)} style={{ background: '#27272a', border: 'none', color: '#fff', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', cursor: 'pointer' }}>
                Cancelar
              </button>
              <button type="submit" disabled={loading} style={{ background: '#eab308', border: 'none', color: '#000', fontWeight: 700, borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}>
                {loading ? 'Enviando...' : 'Confirmar envio'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
