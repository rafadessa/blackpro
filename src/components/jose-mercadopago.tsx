import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, CheckCircle2, Save, Handshake } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { postJoseIntegration } from '@/lib/jose-integrations';
import { useJose } from './jose-provider';

export function JoseMercadoPago() {
  const { user, updateUser } = useJose();
  const [token, setToken] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const connected = user?.has_mp_token === true;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true);
    setError('');
    setSaved(false);
    try {
      await postJoseIntegration('mercadopago', { mp_access_token: token.trim() });
      updateUser({ has_mp_token: true });
      setToken('');
      setSaved(true);
      toast.success('Conectado com sucesso!');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível salvar o Mercado Pago.'
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel mt-6" aria-labelledby="mercadopago-title">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="connection-symbol shrink-0">
            <Handshake size={21} />
          </div>
          <h2 id="mercadopago-title">Mercado Pago (Recebimento de Planos)</h2>
        </div>
        <span
          className={connected ? 'success-text' : 'text-muted-foreground text-xs'}
          role="status"
        >
          {connected ? (
            <>
              <CheckCircle2 size={14} className="inline mr-2" />
              Conectado
            </>
          ) : (
            'Não conectado'
          )}
        </span>
      </div>

      <p
        id="mercadopago-description"
        className="text-sm leading-relaxed text-muted-foreground mb-5"
      >
        Cole seu Access Token de produção do Mercado Pago para o Sérgio gerar o Pix dos
        planos direto na sua conta e ativar o cliente automaticamente após o pagamento.
      </p>

      {!user ? (
        <Button className="brand-button" asChild>
          <Link to="/auth">
            Entrar e conectar
            <ArrowUpRight />
          </Link>
        </Button>
      ) : (
        <form onSubmit={save}>
          <div className="form-field">
            <label htmlFor="mercadopago-token">Access Token do Mercado Pago</label>
            <Input
              id="mercadopago-token"
              name="mp_access_token"
              type="password"
              autoComplete="off"
              aria-describedby="mercadopago-description"
              placeholder="Cole seu Access Token de produção aqui"
              required
              maxLength={16000}
              value={token}
              disabled={pending}
              onChange={(event) => {
                setToken(event.target.value);
                setSaved(false);
                setError('');
              }}
            />
          </div>
          <Button
            className="brand-button"
            type="submit"
            disabled={pending || !token.trim()}
          >
            <Save />
            {pending ? 'Salvando...' : 'Salvar'}
          </Button>
          {error && (
            <p className="error-text mt-4" role="alert">
              {error}
            </p>
          )}
          {saved && (
            <p className="success-text mt-4" role="status">
              <CheckCircle2 size={14} className="inline mr-2" />
              Conectado com sucesso!
            </p>
          )}
        </form>
      )}
    </section>
  );
}