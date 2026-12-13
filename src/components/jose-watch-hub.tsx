import { useEffect, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, CheckCircle2, Save, TvMinimal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { postJoseIntegration } from '@/lib/jose-integrations';
import { useJose } from './jose-provider';

export function JoseWatchHub() {
  const { user, updateUser } = useJose();
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setCode(user?.watch_hub_code ?? '');
  }, [user?.id, user?.watch_hub_code]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true);
    setError('');
    setSaved(false);
    try {
      await postJoseIntegration('watch-hub', { watch_hub_code: code.trim() });
      updateUser({ watch_hub_code: code.trim() });
      setSaved(true);
      toast.success('Código Watch Hub salvo com sucesso.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o código Watch Hub.'
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel mt-6" aria-labelledby="watch-hub-title">
      <div className="connection-card">
        <div className="connection-symbol">
          <TvMinimal size={22} role="img" aria-label="Ícone Watch Hub" />
        </div>
        <div>
          <h2 id="watch-hub-title">Watch Hub</h2>
        </div>
        <span
          className={
            user?.watch_hub_code ? 'success-text' : 'text-muted-foreground text-xs'
          }
          role="status"
        >
          {user?.watch_hub_code ? 'Conectado' : 'Não conectado'}
        </span>
      </div>

      {!user ? (
        <Button className="brand-button" asChild>
          <Link to="/auth">
            Entrar e configurar
            <ArrowUpRight />
          </Link>
        </Button>
      ) : (
        <form onSubmit={save}>
          <div className="form-field">
            <label htmlFor="watch-hub-code">Código Watch Hub</label>
            <Input
              id="watch-hub-code"
              name="watch_hub_code"
              type="text"
              placeholder="Código do seu provedor"
              autoComplete="off"
              value={code}
              required
              disabled={pending}
              onChange={(event) => {
                setCode(event.target.value);
                setSaved(false);
                setError('');
              }}
            />
          </div>
          <Button
            className="brand-button"
            type="submit"
            disabled={pending || !code.trim()}
          >
            <Save />
            {pending ? 'Salvando...' : 'Salvar código'}
          </Button>
          {error && (
            <p className="error-text mt-4" role="alert">
              {error}
            </p>
          )}
          {saved && (
            <p className="success-text mt-4" role="status">
              <CheckCircle2 size={14} className="inline mr-2" />
              Código Watch Hub salvo com sucesso.
            </p>
          )}
        </form>
      )}
    </section>
  );
}