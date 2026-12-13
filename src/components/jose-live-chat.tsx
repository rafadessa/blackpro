import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Info,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJose } from './jose-provider';
import { initials } from '@/lib/jose-data';
import {
  fetchLeads,
  fetchMessages,
  sendMessage,
  toggleLeadAi,
  LEADS_POLL_INTERVAL,
  MESSAGES_POLL_INTERVAL,
  type ChatMessage,
  type Lead,
} from '@/lib/jose-chat';

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type ExtendedLead = Lead & {
  bot_type?: 'sales' | 'support';
  natv_username?: string;
  natv_password?: string;
  email?: string;
};

export function JoseLiveChat({ leadId }: { leadId?: string }) {
  const { token, user } = useJose();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'sales' | 'support'>('sales');

  const leads = useQuery({
    queryKey: ['live-leads', user?.id],
    enabled: !!token,
    queryFn: ({ signal }) => fetchLeads(token ?? '', signal),
    refetchInterval: LEADS_POLL_INTERVAL,
    retry: false,
  });

  const allLeads = (leads.data ?? []) as ExtendedLead[];
  const salesCount = allLeads.filter((l) => l.bot_type !== 'support').length;
  const supportCount = allLeads.filter((l) => l.bot_type === 'support').length;

  const filtered = allLeads
    .filter((l) => (activeTab === 'support' ? l.bot_type === 'support' : l.bot_type !== 'support'))
    .filter((lead) => `${lead.name} ${lead.phone ?? ''}`.toLowerCase().includes(search.toLowerCase()));

  const selected = allLeads.find((lead) => lead.id === leadId);

  return (
    <section className={`live-chat ${leadId ? 'has-conversation' : ''}`} aria-label="Conversas ao vivo">
      <aside className="live-chat-sidebar">
        <div className="live-chat-list-heading">
          <h1>Conversas</h1>
          <span className="count-chip">{allLeads.length}</span>
        </div>

        <div className="search-box">
          <Search />
          <Input
            aria-label="Buscar conversa"
            placeholder="Buscar cliente..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            style={{
              padding: '8px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              border: activeTab === 'sales' ? '1px solid #2563eb' : '1px solid #cbd5e1',
              background: activeTab === 'sales' ? '#2563eb' : '#ffffff',
              color: activeTab === 'sales' ? '#ffffff' : '#475569',
              cursor: 'pointer',
            }}
          >
            Vendas ({salesCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('support')}
            style={{
              padding: '8px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 600,
              border: activeTab === 'support' ? '1px solid #2563eb' : '1px solid #cbd5e1',
              background: activeTab === 'support' ? '#2563eb' : '#ffffff',
              color: activeTab === 'support' ? '#ffffff' : '#475569',
              cursor: 'pointer',
            }}
          >
            Suporte ({supportCount})
          </button>
        </div>

        {leads.error && (
          <p role="alert" className="live-chat-error">
            {leads.error.message}
          </p>
        )}

        <nav className="live-leads" aria-label="Clientes em conversa">
          {filtered.map((lead) => (
            <Button
              asChild
              variant="ghost"
              key={lead.id}
              className={`live-lead ${lead.id === leadId ? 'selected' : ''}`}
            >
              <Link to="/conversas/$id" params={{ id: lead.id }}>
                <span className="avatar">{initials(lead.name)}</span>
                <span className="live-lead-copy">
                  <strong>{lead.name}</strong>
                  <span className="live-lead-preview">{lead.last_message || 'Sem mensagens'}</span>
                  <span className="live-lead-tags">
                    <span className={`live-stage ${lead.stage === 'ATIVO' ? 'active' : ''}`}>
                      {lead.stage}
                    </span>
                    {lead.needs_human && <span className="human-tag">Humano</span>}
                  </span>
                </span>
              </Link>
            </Button>
          ))}
        </nav>

        {!filtered.length && !leads.error && (
          <p className="live-chat-empty">
            {leads.isPending ? 'Carregando conversas...' : 'Nenhuma conversa encontrada.'}
          </p>
        )}
      </aside>

      {leadId ? (
        <Conversation
          key={`${user?.id}-${leadId}`}
          leadId={leadId}
          lead={selected}
          token={token ?? ''}
          ownerId={user?.id ?? ''}
        />
      ) : (
        <div className="live-chat-placeholder">
          <MessageCircle size={36} />
          <h2>Conversas do WhatsApp</h2>
          <p>Selecione um cliente</p>
        </div>
      )}
    </section>
  );
}

function Conversation({
  leadId,
  lead,
  token,
  ownerId,
}: {
  leadId: string;
  lead: ExtendedLead | undefined;
  token: string;
  ownerId: string;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const triggerToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const apiRequest = async (path: string, options: RequestInit = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
    const raw = await res.text();
    let data: any = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(`Servidor retornou resposta inválida (HTTP ${res.status})`);
    }
    if (!res.ok) {
      throw new Error(data.error || data.message || `Erro HTTP ${res.status}`);
    }
    return data;
  };

  const end = useRef<HTMLDivElement>(null);
  const queryKey = ['live-messages', ownerId, leadId];
  const messages = useQuery({
    queryKey,
    enabled: !!token && !sending,
    queryFn: ({ signal }) => fetchMessages(token, leadId, signal),
    refetchInterval: sending ? false : MESSAGES_POLL_INTERVAL,
    retry: false,
  });

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.data]);

  const send = useMutation({
    mutationFn: (value: string) => sendMessage(token, leadId, value),
    onMutate: async (value) => {
      setError('');
      setSending(true);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ChatMessage[]>(queryKey);
      const optimisticId = `pending-${crypto.randomUUID()}`;
      queryClient.setQueryData<ChatMessage[]>(queryKey, (current) => [
        ...(current ?? []),
        { id: optimisticId, text: value, sender: 'human', pending: true },
      ]);
      setText('');
      return { previous, optimisticId, value };
    },
    onError: (failure, _value, context) => {
      queryClient.setQueryData(queryKey, context?.previous ?? []);
      setText(context?.value ?? '');
      setError(failure.message);
    },
    onSuccess: (message, _value, context) => {
      queryClient.setQueryData<ChatMessage[]>(queryKey, (current) =>
        (current ?? []).map((item) =>
          item.id === context?.optimisticId ? message ?? { ...item, pending: false } : item
        )
      );
      void queryClient.invalidateQueries({ queryKey: ['live-leads', ownerId] });
      void queryClient.invalidateQueries({ queryKey });
    },
    onSettled: () => setSending(false),
  });

  const toggle = useMutation({
    mutationFn: (paused: boolean) => toggleLeadAi(token, leadId, paused),
    onMutate: () => setError(''),
    onError: (failure) => {
      setError(failure.message);
      triggerToast(failure.message || 'Erro ao alterar IA', 'error');
    },
    onSuccess: (_result, paused) => {
      queryClient.setQueryData<Lead[]>(['live-leads', ownerId], (current) =>
        current?.map((item) =>
          item.id === leadId ? { ...item, ai_paused: paused, needs_human: paused } : item
        )
      );
      void queryClient.invalidateQueries({ queryKey: ['live-leads', ownerId] });
      triggerToast(
        paused ? 'Conversa assumida! IA pausada.' : 'IA do Sérgio reativada!',
        'success'
      );
    },
  });

  const handleCreateTest = async () => {
    try {
      setActionLoading(true);
      const data = await apiRequest(`/api/leads/${leadId}/generate-test`, { method: 'POST' });
      triggerToast(`Teste gerado! Usuário: ${data.usuario}`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['live-leads', ownerId] });
    } catch (err: any) {
      triggerToast(err.message || 'Erro ao gerar teste', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddTime = async (hours: number) => {
    try {
      setActionLoading(true);
      await apiRequest(`/api/leads/${leadId}/add-time`, {
        method: 'POST',
        body: JSON.stringify({ hours }),
      });
      triggerToast(`+${hours}h adicionadas com sucesso!`, 'success');
    } catch (err: any) {
      triggerToast(err.message || 'Erro ao adicionar tempo', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetLead = async () => {
    try {
      setActionLoading(true);
      await apiRequest(`/api/leads/${leadId}/reset`, { method: 'POST' });
      triggerToast('Lead resetado com sucesso!', 'success');
      void queryClient.invalidateQueries({ queryKey: ['live-leads', ownerId] });
    } catch (err: any) {
      triggerToast(err.message || 'Erro ao resetar lead', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!confirm('Tem certeza que deseja deletar este lead?')) return;
    try {
      setActionLoading(true);
      await apiRequest(`/api/leads/${leadId}`, { method: 'DELETE' });
      setShowInfoDrawer(false);
      void queryClient.invalidateQueries({ queryKey: ['live-leads', ownerId] });
    } catch (err: any) {
      triggerToast(err.message || 'Erro ao deletar lead', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const rawPhone = lead?.phone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  const whatsappDirectLink = `https://wa.me/${cleanPhone}`;

  const leadData = lead
    ? {
        ...lead,
        natv_username: lead.natv_username || 'Não gerado',
        natv_password: lead.natv_password || '••••••••',
        chosen_app: lead.chosen_app || 'ZUXO PLAYER',
        email: lead.email || `${cleanPhone || 'cliente'}@sergiobot.com`,
        ai_paused: Boolean(lead.ai_paused || lead.needs_human),
      }
    : null;

  return (
    <div className="live-conversation">
      <header className="chat-header">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/conversas" aria-label="Voltar às conversas">
            <ArrowLeft />
          </Link>
        </Button>
        <span className="avatar">{initials(lead?.name ?? 'Cliente')}</span>
        <div className="live-chat-title">
          <h2>{lead?.name ?? 'Cliente'}</h2>
          <p>
            <Zap size={12} />
            {leadData?.ai_paused ? 'IA pausada · atendimento humano' : 'Sérgio ativo'}
          </p>
        </div>
        <div className="chat-header-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <a
            href={whatsappDirectLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring h-9 px-3 bg-blue-600 text-white hover:bg-blue-700"
            title="Abrir WhatsApp"
          >
            <ExternalLink size={14} style={{ marginRight: '4px' }} /> WhatsApp
          </a>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowInfoDrawer(true)}
            aria-label="Detalhes do lead"
            title="Detalhes do lead"
          >
            <Info size={18} />
          </Button>
          <Button
            variant="outline"
            disabled={!lead || toggle.isPending}
            onClick={() => toggle.mutate(!leadData?.ai_paused)}
          >
            {leadData?.ai_paused ? <Play /> : <Pause />}
            {leadData?.ai_paused ? 'Reativar Sérgio' : 'Pausar IA'}
          </Button>
        </div>
      </header>

      {(error || messages.error) && (
        <p role="alert" className="live-chat-error">
          {error || messages.error?.message}
        </p>
      )}

      <div
        className="chat-messages live-message-list"
        role="log"
        aria-label="Mensagens da conversa"
        aria-live="polite"
      >
        {(messages.data ?? []).map((message, index) => {
          const mediaUrl = (message as ChatMessage & { media_url?: string }).media_url;
          return (
            <div
              className={`message-bubble ${message.sender !== 'client' ? 'agent' : ''} ${
                message.sender === 'jose_ai' ? 'jose-ai-message' : ''
              }`}
              key={message.id ?? `${message.created_at}-${index}`}
            >
              {mediaUrl && (
                <div className="message-image-container" style={{ marginBottom: '8px' }}>
                  <img
                    src={mediaUrl}
                    alt="Mídia enviada pelo cliente"
                    style={{ maxWidth: '100%', maxHeight: '250px', borderRadius: '8px', objectFit: 'cover' }}
                  />
                </div>
              )}
              <p>{message.text}</p>
              <small>
                {message.sender === 'jose_ai' ? (
                  <span className="message-sender">
                    <Zap size={10} />
                    Sérgio IA
                  </span>
                ) : message.sender === 'human' ? (
                  <span className="message-sender">Você</span>
                ) : (
                  lead?.name ?? 'Cliente'
                )}
                {message.pending
                  ? ' · Enviando...'
                  : message.created_at && !Number.isNaN(Date.parse(message.created_at))
                    ? ` · ${new Date(message.created_at).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
              </small>
            </div>
          );
        })}
        {!messages.data?.length && !messages.error && (
          <p className="live-chat-empty">
            {messages.isPending ? 'Carregando mensagens...' : 'Nenhuma conversa encontrada.'}
          </p>
        )}
        <div ref={end} />
      </div>

      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim() && !send.isPending) send.mutate(text.trim());
        }}
      >
        <Input
          aria-label="Mensagem"
          placeholder="Escreva sua resposta..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={send.isPending || !token}
        />
        <Button
          type="submit"
          size="icon"
          className="brand-button"
          aria-label="Enviar mensagem"
          title="Enviar mensagem"
          disabled={send.isPending || !text.trim() || !token}
        >
          <Send />
        </Button>
      </form>

      {showInfoDrawer && leadData && (
        <div
          className="lead-info-drawer-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'flex-end',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div
            className="lead-info-drawer"
            style={{
              width: '420px',
              maxWidth: '100vw',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              height: '100%',
              paddingTop: '36px',
              paddingLeft: '24px',
              paddingRight: '24px',
              paddingBottom: '32px',
              overflowY: 'auto',
              borderLeft: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              boxShadow: '-8px 0 32px rgba(15, 23, 42, 0.14)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                Dados do lead
              </h3>
              <button
                type="button"
                onClick={() => setShowInfoDrawer(false)}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {toast && (
              <div
                style={{
                  background: toast.type === 'error' ? '#dc2626' : '#059669',
                  color: '#ffffff',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  textAlign: 'center',
                  fontWeight: 600,
                }}
              >
                {toast.msg}
              </div>
            )}

            <div
              style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                {leadData.name}
              </div>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '6px',
                  letterSpacing: '0.5px',
                }}
              >
                {leadData.stage ? leadData.stage.toUpperCase() : 'NOVO'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                disabled={actionLoading || toggle.isPending}
                onClick={() => toggle.mutate(!leadData.ai_paused)}
                style={{
                  background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <UserPlus size={15} /> {leadData.ai_paused ? 'Devolver pra IA' : 'Assumir Conversa'}
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleResetLead}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#0f172a',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <RefreshCw size={15} /> Resetar
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCreateTest}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#0f172a',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <Zap size={15} /> {actionLoading ? 'Aguarde...' : 'Criar teste'}
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleDeleteLead}
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '12px',
                  color: '#dc2626',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <Trash2 size={15} /> Deletar
              </button>
            </div>

            <div
              style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#64748b' }}>
                <span>ESTÁGIO</span>
                <span style={{ color: '#0f172a', fontWeight: 600, background: '#e2e8f0', padding: '2px 8px', borderRadius: '4px' }}>
                  {leadData.stage || 'NOVO'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#64748b' }}>
                <span>Usuário</span>
                <span style={{ color: '#0f172a', fontFamily: 'monospace', fontWeight: 600 }}>
                  {leadData.natv_username}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#64748b' }}>
                <span>Senha</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                    {showPassword ? leadData.natv_password : '••••••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      background: '#e2e8f0',
                      border: 'none',
                      color: '#334155',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#64748b' }}>
                <span>App</span>
                <span style={{ color: '#0f172a', fontWeight: 600 }}>{leadData.chosen_app}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', color: '#64748b' }}>
                <span>Status</span>
                <span style={{ color: leadData.ai_paused ? '#d97706' : '#059669', fontWeight: 600 }}>
                  {leadData.ai_paused ? 'Atendimento Humano' : 'Ativo (Sérgio)'}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`Usuário: ${leadData.natv_username}\nSenha: ${leadData.natv_password}`);
                  triggerToast('Dados copiados!');
                }}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '10px 4px',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Copy size={14} /> Copiar dados
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(whatsappDirectLink);
                  triggerToast('Link copiado!');
                }}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '10px 4px',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <ExternalLink size={14} /> Copiar link
              </button>
              <button
                type="button"
                onClick={() => triggerToast(`App: ${leadData.chosen_app}`)}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '10px 4px',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Info size={14} /> App info
              </button>
            </div>

            <div
              style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', marginBottom: '10px' }}>
                Teste expirado — dar mais tempo?
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAddTime(1)}
                  style={{
                    background: '#e2e8f0',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px',
                    color: '#0f172a',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  +1 h
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAddTime(3)}
                  style={{
                    background: '#e2e8f0',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px',
                    color: '#0f172a',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  +3 h
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAddTime(6)}
                  style={{
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  +6 h
                </button>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'center' }}>
                até 6 h por teste · não gasta crédito
              </div>
            </div>

            <div
              style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px' }}>
                LEAD
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>Telefone</span>
                <span style={{ color: '#0f172a', fontWeight: 500 }}>{leadData.phone}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: '#64748b' }}>E-mail</span>
                <span style={{ color: '#0f172a', fontWeight: 500 }}>{leadData.email}</span>
              </div>
            </div>

            <div style={{ marginTop: 'auto' }}>
              <a
                href={whatsappDirectLink}
                target="_blank"
                rel="noopener noreferrer"
                className="brand-button inline-flex items-center justify-center rounded-xl text-sm font-semibold h-12 px-4"
                style={{
                  width: '100%',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <ExternalLink size={18} /> Abrir Chat no WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}