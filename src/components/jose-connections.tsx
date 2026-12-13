import { useState, useEffect } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { KeyRound, ArrowUpRight, ShieldCheck, CheckCircle2, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useJose } from './jose-provider';
import { postJoseIntegration } from '@/lib/jose-integrations';
import { JoseWhatsApp } from './jose-whatsapp';
import { JoseWatchHub } from './jose-watch-hub';
import { JoseMaxPlayer } from './jose-maxplayer';
import { JoseMercadoPago } from './jose-mercadopago';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

export function JoseConnections({ onboarding = false }: { onboarding?: boolean }) {
  const { user, token, updateUser } = useJose();
  const [apiKey, setApiKey] = useState('');
  const [step, setStep] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [validated, setValidated] = useState(false);

  // Estados do WhatsApp de Suporte
  const [supportPhone, setSupportPhone] = useState('');
  const [savedSupportPhone, setSavedSupportPhone] = useState('');
  const [supportPending, setSupportPending] = useState(false);
  const [supportError, setSupportError] = useState('');
  const [supportSaved, setSupportSaved] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const storageKey = `jose_support_whatsapp_${user.id}`;
    const fromUser = (user as any)?.support_whatsapp || '';
    const fromStorage = localStorage.getItem(storageKey) || '';
    const initial = fromUser || fromStorage;

    if (initial) {
      setSupportPhone(initial);
      setSavedSupportPhone(initial);
    }

    if (!token) return;
    let active = true;

    async function loadSupportWhatsApp() {
      try {
        const res = await fetch(`${API_BASE}/api/reseller/support-whatsapp`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const phone = data?.support_whatsapp || '';
        if (active && phone) {
          setSupportPhone(phone);
          setSavedSupportPhone(phone);
          localStorage.setItem(storageKey, phone);
        }
      } catch {
        // mantém valor local se a rota GET não estiver disponível
      }
    }

    void loadSupportWhatsApp();
    return () => {
      active = false;
    };
  }, [user, token]);

  async function connect(event: React.FormEvent) {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true);
    setError('');
    setValidated(false);
    try {
      const cleanToken = apiKey.trim();
      const result = await postJoseIntegration('sigma', {
        sigma_token: cleanToken,
        natv_api_key: cleanToken,
      });
      const credits = Number(
        result['sigma_credits'] ?? result['natv_credits'] ?? result['credits']
      );
      updateUser({
        has_sigma_token: true,
        has_natv_key: true,
        ...(Number.isFinite(credits) ? { natv_credits: credits } : {}),
      });
      setValidated(true);
      setApiKey('');
      if (onboarding) setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível validar o painel Sigma.');
    } finally {
      setPending(false);
    }
  }

  async function saveSupportWhatsApp(event: React.FormEvent) {
    event.preventDefault();
    if (!token || supportPending) return;
    setSupportPending(true);
    setSupportError('');
    setSupportSaved(false);
    try {
      const cleanPhone = supportPhone.trim();
      const res = await fetch(`${API_BASE}/api/reseller/support-whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ support_whatsapp: cleanPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar WhatsApp de suporte.');

      const finalPhone = data.support_whatsapp || cleanPhone;
      setSupportPhone(finalPhone);
      setSavedSupportPhone(finalPhone);
      if (user) {
        localStorage.setItem(`jose_support_whatsapp_${user.id}`, finalPhone);
        updateUser({ support_whatsapp: finalPhone } as any);
      }
      setSupportSaved(true);
    } catch (err) {
      setSupportError(err instanceof Error ? err.message : 'Erro ao salvar WhatsApp de suporte.');
    } finally {
      setSupportPending(false);
    }
  }

  const connected = Boolean(user?.has_sigma_token || user?.has_natv_key);

  return (
    <div className="setup-panel">
      {onboarding && (
        <div className="setup-stepper">
          <div className={`setup-step ${step === 1 ? 'active' : ''}`}>
            <b>01</b>Painel Sigma
          </div>
          <div className={`setup-step ${step === 2 ? 'active' : ''}`}>
            <b>02</b>WhatsApp
          </div>
        </div>
      )}

      {(!onboarding || step === 1) && (
        <section className="panel mb-6">
          <div className="connection-card">
            <div className="connection-symbol">
              <KeyRound size={21} />
            </div>
            <div>
              <h2>Painel Sigma</h2>
              <p>Integração Reseller API</p>
            </div>
            <span className={connected ? 'success-text' : 'text-muted-foreground text-xs'}>
              {connected ? 'Conectado' : 'Não conectado'}
            </span>
          </div>
          {connected && (
            <p className="success-text mb-5">
              <CheckCircle2 size={14} className="inline mr-2" />
              {user?.name} · {user?.natv_credits} créditos disponíveis
            </p>
          )}
          {!user ? (
            <>
              <p className="form-note mb-4">
                Entre na sua conta para conectar seu painel. O token do Sigma fica protegido e nunca aparece no navegador depois de salvo.
              </p>
              <Button className="brand-button" asChild>
                <Link to="/auth">
                  Entrar e conectar
                  <ArrowUpRight />
                </Link>
              </Button>
            </>
          ) : (
            <form onSubmit={connect}>
              <div className="form-field">
                <label htmlFor="sigma-key">Token da API Sigma</label>
                <Input
                  id="sigma-key"
                  type="password"
                  autoComplete="off"
                  placeholder="Cole aqui seu Token Bearer do Sigma"
                  value={apiKey}
                  required
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
              <Button className="brand-button" type="submit" disabled={pending || !apiKey.trim()}>
                <ShieldCheck />
                {pending ? 'Validando painel...' : 'Validar Painel Sigma'}
              </Button>
              {onboarding && connected && (
                <Button type="button" variant="outline" className="ml-3" onClick={() => setStep(2)}>
                  Continuar
                  <ArrowUpRight />
                </Button>
              )}
              {error && (
                <p className="error-text mt-4" role="alert">
                  {error}
                </p>
              )}
              {validated && (
                <p className="success-text mt-4" role="status">
                  Painel Sigma validado com sucesso.
                </p>
              )}
            </form>
          )}
        </section>
      )}

      {(!onboarding || step === 2) && (
        <section className="panel">
          <JoseWhatsApp />
          {onboarding && (
            <div className="mt-5 flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)}>
                Voltar
              </Button>
              <Button variant="ghost" onClick={() => navigate({ to: '/' })}>
                Ir para o painel
                <ArrowUpRight />
              </Button>
            </div>
          )}
        </section>
      )}

      {!onboarding && (
        <>
          <JoseWatchHub />
          <JoseMaxPlayer />
          <JoseMercadoPago />

          {user && (
            <section className="panel mt-6">
              <div className="connection-card">
                <div className="connection-symbol">
                  <Headphones size={21} />
                </div>
                <div>
                  <h2>WhatsApp de Suporte</h2>
                  <p>Recebe alerta quando o Sérgio chamar um humano</p>
                </div>
                {savedSupportPhone && (
                  <span className="success-text text-xs">
                    <CheckCircle2 size={14} className="inline mr-1" />
                    Salvo
                  </span>
                )}
              </div>
              <form onSubmit={saveSupportWhatsApp}>
                <div className="form-field">
                  <label htmlFor="support-whatsapp">Número do WhatsApp (com DDD)</label>
                  <Input
                    id="support-whatsapp"
                    type="tel"
                    placeholder="Ex: 51999999999"
                    value={supportPhone}
                    required
                    onChange={(e) => setSupportPhone(e.target.value)}
                  />
                </div>
                <Button className="brand-button" type="submit" disabled={supportPending || !supportPhone.trim()}>
                  <ShieldCheck />
                  {supportPending ? 'Salvando...' : 'Salvar WhatsApp de Suporte'}
                </Button>
                {supportError && (
                  <p className="error-text mt-4" role="alert">
                    {supportError}
                  </p>
                )}
                {supportSaved && (
                  <p className="success-text mt-4" role="status">
                    WhatsApp de suporte salvo com sucesso.
                  </p>
                )}
              </form>
            </section>
          )}
        </>
      )}
    </div>
  );
}