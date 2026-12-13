import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck, Globe } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { JoseMark } from '@/components/jose-brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestSigmaLogin, requestNotifiqueLogin } from '@/lib/natv-auth';
import { useJose } from '@/components/jose-provider';
import { joseHead } from '@/lib/jose-head';

export const Route = createFileRoute('/auth')({
  head: () =>
    joseHead(
      'Entrar no Sérgio',
      'Acesse sua revenda no Sérgio usando seu Token da API Sigma ou sua Chave da API Notifique.'
    ),
  component: Auth,
});

type LoginMode = 'sigma' | 'notifique';
type SigmaPreset = 'default' | 'life' | 'custom';

function normalizeSigmaUrl(raw: string): string {
  const clean = raw.trim().replace(/\/+$/, '');
  if (!clean) return '';
  const withProto = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
  return withProto.replace(/\/api\/reseller-api\/v1$/i, '');
}

function Auth() {
  const [mode, setMode] = useState<LoginMode>('sigma');
  const [sigmaPreset, setSigmaPreset] = useState<SigmaPreset>('default');
  const [sigmaUrl, setSigmaUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, login } = useJose();

  useEffect(() => {
    if (user && !pending) void navigate({ to: '/', replace: true });
  }, [user, pending, navigate]);

  function switchMode(nextMode: LoginMode) {
    if (pending || nextMode === mode) return;
    setMode(nextMode);
    setApiKey('');
    setError('');
  }

  function handlePresetChange(next: SigmaPreset) {
    setSigmaPreset(next);
    setError('');
    if (next === 'default') setSigmaUrl('');
    else if (next === 'life') setSigmaUrl('https://life.sigma.vin');
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleanKey = apiKey.trim();
    if (!cleanKey) return;

    setPending(true);
    setError('');
    try {
      const normalizedUrl =
        mode === 'sigma' && sigmaPreset !== 'default' ? normalizeSigmaUrl(sigmaUrl) : '';

      if (mode === 'sigma' && sigmaPreset === 'custom' && !normalizedUrl) {
        throw new Error('Informe a URL do seu painel Sigma (ex: https://life.sigma.vin).');
      }

      const result =
        mode === 'sigma'
          ? await (requestSigmaLogin as (token: string, baseUrl?: string) => Promise<any>)(
              cleanKey,
              normalizedUrl || undefined
            )
          : await requestNotifiqueLogin(cleanKey);

      if (normalizedUrl && result?.user?.id) {
        localStorage.setItem(`sigma_base_url_${result.user.id}`, normalizedUrl);
      }

      await queryClient.cancelQueries();
      queryClient.clear();
      login(result);
      setApiKey('');
      await navigate({ to: '/', replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível acessar sua revenda.'
      );
    } finally {
      setPending(false);
    }
  }

  const isSigma = mode === 'sigma';

  return (
    <div className="auth-layout">
      <div className="brand auth-brand">
        <JoseMark />
        <span>
          Sér<span className="gradient-text">gio</span>
          <sup>AI</sup>
        </span>
      </div>

      <div className="auth-content">
        <h1>Sua revenda, no Sérgio.</h1>
        <p>
          {isSigma
            ? 'Entre com o Token da Reseller API gerado no seu painel Sigma.'
            : 'Não tem Reseller API no Sigma? Entre com sua Chave da API do Gestor Notifique.'}
        </p>

        <div className="mb-4 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={isSigma ? 'default' : 'outline'}
            className={isSigma ? 'brand-button' : undefined}
            disabled={pending}
            onClick={() => switchMode('sigma')}
          >
            <KeyRound size={14} />
            Painel Sigma
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!isSigma ? 'default' : 'outline'}
            className={!isSigma ? 'brand-button' : undefined}
            disabled={pending}
            onClick={() => switchMode('notifique')}
          >
            <ShieldCheck size={14} />
            Gestor Notifique
          </Button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {isSigma && (
            <>
              <div className="form-field">
                <label htmlFor="auth-sigma-preset">Servidor / Painel Sigma</label>
                <select
                  id="auth-sigma-preset"
                  value={sigmaPreset}
                  disabled={pending}
                  onChange={(e) => handlePresetChange(e.target.value as SigmaPreset)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="default">Painel Sigma Padrão</option>
                  <option value="life">Life Sigma (life.sigma.vin)</option>
                  <option value="custom">Outro Painel Sigma (URL personalizada)</option>
                </select>
              </div>

              {sigmaPreset !== 'default' && (
                <div className="form-field">
                  <label htmlFor="auth-sigma-url" className="flex items-center gap-1.5">
                    <Globe size={13} /> URL do Painel Sigma
                  </label>
                  <Input
                    id="auth-sigma-url"
                    type="url"
                    placeholder="https://life.sigma.vin"
                    value={sigmaUrl}
                    required
                    disabled={pending}
                    readOnly={sigmaPreset === 'life'}
                    onChange={(e) => setSigmaUrl(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <div className="form-field">
            <label htmlFor="auth-key">
              {isSigma ? 'Token da API Sigma' : 'Chave da API Notifique'}
            </label>
            <div className="relative flex items-center">
              <Input
                id="auth-key"
                type={visible ? 'text' : 'password'}
                autoComplete="off"
                placeholder={
                  isSigma
                    ? 'Cole aqui seu Token Bearer do Sigma'
                    : 'Cole aqui sua Chave da API Notifique'
                }
                value={apiKey}
                required
                disabled={pending}
                onChange={(e) => setApiKey(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Ocultar token' : 'Mostrar token'}
                className="absolute right-2.5 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <Button className="brand-button w-full" type="submit" disabled={pending || !apiKey.trim()}>
            <LockKeyhole size={15} />
            {pending ? 'Entrando...' : 'Entrar na revenda'}
            <ArrowUpRight size={15} />
          </Button>

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}