import { createFileRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { Zap, Link2, CheckCircle2, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading } from '@/components/jose-common';
import { useJose } from '@/components/jose-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { joseHead } from '@/lib/jose-head';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

export const Route = createFileRoute('/_authenticated/gestor')({
  head: () =>
    joseHead(
      'Gestor',
      'Escolha seu gestor de cobranças e renovações: Sérgio, Inove ou Notifique.'
    ),
  component: Manager,
});

function Manager() {
  const { user, token: authToken, demo } = useJose();
  const [manager, setManager] = useState<'native' | 'inove' | 'notifique'>('native');
  const [connectedProvider, setConnectedProvider] = useState<'native' | 'inove' | 'notifique' | null>(null);
  const [webhook, setWebhook] = useState('');
  const [gestorToken, setGestorToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!user) return;
    const saved = localStorage.getItem(`jose_manager_${user.id}`);
    if (saved === 'native' || saved === 'inove' || saved === 'notifique') {
      setManager(saved);
    }

    if (!authToken || demo) return;
    let active = true;
    setLoading(true);

    async function loadGestor() {
      try {
        const res = await fetch(`${API_BASE}/api/reseller/gestor`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        const prov =
          data.provider === 'inove' || data.provider === 'notifique'
            ? data.provider
            : 'native';

        setManager(prov);
        setWebhook(data.webhook_url || '');
        setGestorToken(data.token || '');

        if (prov === 'native' || data.token) {
          setConnectedProvider(prov);
        }
      } catch {
        // mantém estado local se falhar
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadGestor();
    return () => {
      active = false;
    };
  }, [user, authToken, demo]);

  async function save() {
    if (!user || demo || !authToken) {
      toast.info('Seleção demonstrativa. Entre na sua conta para salvar.');
      return;
    }

    if (manager === 'inove' && !webhook.trim()) {
      toast.error('Informe o Workspace ID do Gestor Inove.');
      return;
    }
    if (manager !== 'native' && !gestorToken.trim()) {
      toast.error('Informe o Token / API Key de integração.');
      return;
    }

    setPending(true);
    try {
      if (manager === 'native') {
        const res = await fetch(`${API_BASE}/api/reseller/gestor`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ provider: 'native', webhook_url: '', token: '' }),
        });
        if (!res.ok) {
          toast.error('Erro ao ativar Gestor Nativo.');
          return;
        }

        setConnectedProvider('native');
        localStorage.setItem(`jose_manager_${user.id}`, 'native');
        toast.success('Gestor Nativo do Sérgio ativado!');
        return;
      }

      const res = await fetch(`${API_BASE}/api/reseller/gestor`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider: manager,
          webhook_url: webhook.trim(),
          token: gestorToken.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Não foi possível validar a conexão com o gestor.');
        return;
      }

      if (data.webhook_url) setWebhook(data.webhook_url);
      setConnectedProvider(manager);
      localStorage.setItem(`jose_manager_${user.id}`, manager);

      if (manager === 'notifique' && Array.isArray(data.servidores) && data.servidores.length > 0) {
        toast.success(
          `Notifique conectado! ${data.servidores.length} servidor(es) encontrado(s).`
        );
      } else {
        toast.success(
          manager === 'inove'
            ? 'Gestor Inove validado e conectado com sucesso!'
            : 'Gestor Notifique validado e conectado com sucesso!'
        );
      }
    } catch {
      toast.error('Erro de conexão ao salvar o gestor.');
    } finally {
      setPending(false);
    }
  }

  return (
    <JoseShell>
      <PageHeading
        title="Uma gestão do seu jeito."
        subtitle="Escolha quem cuida das cobranças e renovações."
      />
      <div className="manager-options">
        {[
          {
            id: 'native' as const,
            name: 'Gestor Nativo do Sérgio',
            text: 'Cobrança automática no vencimento e renovação no Sigma, em um só lugar.',
            icon: Zap,
          },
          {
            id: 'inove' as const,
            name: 'Inove',
            text: 'Conecte sua operação ao Gestor Inove com Workspace ID e API Key.',
            icon: Link2,
          },
          {
            id: 'notifique' as const,
            name: 'Notifique',
            text: 'Mantenha suas cobranças no Notifique e sincronize com o Sérgio.',
            icon: Link2,
          },
        ].map((item) => (
          <Button
            variant="ghost"
            className={`manager-option ${manager === item.id ? 'selected' : ''}`}
            key={item.id}
            onClick={() => setManager(item.id)}
            aria-pressed={manager === item.id}
          >
            <item.icon />
            <strong>{item.name}</strong>
            <p>{item.text}</p>
            {connectedProvider === item.id && (
              <span className="success-text text-xs mt-1 inline-flex items-center gap-1">
                <CheckCircle2 size={13} />
                Conectado
              </span>
            )}
            {manager === item.id && <CheckCircle2 className="manager-check" />}
          </Button>
        ))}
      </div>

      <section className="manager-form">
        {loading ? (
          <div className="flex items-center gap-2 text-sm opacity-75 mb-5">
            <Loader2 size={16} className="animate-spin text-blue-600" />
            Carregando configuração salva...
          </div>
        ) : (
          manager !== 'native' && (
            <>
              <div className="form-field">
                <label htmlFor="webhook">
                  {manager === 'inove'
                    ? 'Workspace ID (Gestor Inove)'
                    : 'ID do Servidor Notifique (opcional)'}
                </label>
                <Input
                  id="webhook"
                  type="text"
                  placeholder={
                    manager === 'inove'
                      ? 'Cole o Workspace ID do Inove'
                      : 'Deixe em branco para detectar automaticamente'
                  }
                  value={webhook}
                  onChange={(e) => setWebhook(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="manager-token">
                  {manager === 'inove' ? 'API Key do Inove' : 'Chave da API Notifique'}
                </label>
                <Input
                  id="manager-token"
                  type="password"
                  autoComplete="off"
                  placeholder={
                    manager === 'inove'
                      ? 'Cole sua API Key (workspace:read, clients:read, clients:write)'
                      : 'Cole sua chave Bearer do Notifique'
                  }
                  value={gestorToken}
                  onChange={(e) => setGestorToken(e.target.value)}
                />
              </div>
            </>
          )
        )}

        <p className="form-note mb-5">
          {manager === 'native'
            ? 'Cobranças de vencimento e renovação automática via Pix funcionam direto pelo Sérgio e Sigma.'
            : manager === 'inove'
            ? 'Ao salvar, o Sérgio valida o Workspace ID e a API Key no Gestor Inove e sincroniza cada venda automaticamente.'
            : 'Ao salvar, o Sérgio valida sua chave no Notifique e sincroniza os vencimentos sem consumir crédito duplicado.'}
        </p>

        <Button className="brand-button" onClick={save} disabled={pending || loading}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {pending ? 'Validando e salvando...' : 'Salvar preferência'}
        </Button>
      </section>
    </JoseShell>
  );
}