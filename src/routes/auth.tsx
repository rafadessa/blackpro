import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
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

function Auth() {
  const [mode, setMode] = useState<LoginMode>('sigma');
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

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleanKey = apiKey.trim();
    if (!cleanKey) return;

    setPending(true);
    setError('');
    try {
      const result =
        mode === 'sigma'
          ? await requestSigmaLogin(cleanKey)
          : await requestNotifiqueLogin(cleanKey);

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
            : 'Não tem Reseller API no Sigma? Entre