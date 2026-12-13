import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, CheckCircle2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { postJoseIntegration } from '@/lib/jose-integrations';
import logo from '@/assets/maxplayer-logo.webp.asset.json';
import { useJose } from './jose-provider';

export function JoseMaxPlayer() {
  const { user, updateUser } = useJose();
  const [token, setToken] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const connected = user?.has_maxplayer_token === true;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || pending) return;
    setPending(true); setError(''); setSaved(false);
    try {
      await postJoseIntegration('maxplayer', { maxplayer_token: token.trim() });
      updateUser({ has_maxplayer_token: true });
      setToken(''); setSaved(true);
      toast.success('Salvo com sucesso!');
    } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível salvar a conexão MaxPlayer.'); }
    finally { setPending(false); }
  }

  return <section className="panel mt-6" aria-labelledby="maxplayer-title">
    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div className="min-w-0"><img src={logo.url} alt="Logotipo oficial MaxPlayer" className="h-8 w-36 object-contain object-left"/><h2 id="maxplayer-title" className="sr-only">MaxPlayer</h2></div>
      <span className={connected ? 'success-text' : 'text-muted-foreground text-xs'} role="status">{connected ? <><CheckCircle2 size={14} className="inline mr-2"/>Conectado</> : 'Não conectado'}</span>
    </div>
    <p className="text-sm leading-relaxed text-muted-foreground mb-5">Integre sua conta do MaxPlayer para que o José crie os usuários e vincule as listas de forma 100% automática.</p>
    {!user ? <Button asChild><Link to="/auth">Entrar e conectar<ArrowUpRight/></Link></Button> : <form onSubmit={save}>
      <div className="form-field"><label htmlFor="maxplayer-token">Token de API MaxPlayer</label>
        <Input id="maxplayer-token" name="maxplayer_token" type="password" autoComplete="off" placeholder="Cole o seu Bearer Token do MaxPlayer aqui" required value={token} disabled={pending} onChange={event => { setToken(event.target.value); setSaved(false); setError(''); }}/>
      </div>
      <Button type="submit" disabled={pending || !token.trim()}><Save/>{pending ? 'Salvando...' : 'Salvar e Conectar'}</Button>
      {error && <p className="error-text mt-4" role="alert">{error}</p>}
      {saved && <p className="success-text mt-4" role="status"><CheckCircle2 size={14} className="inline mr-2"/>Salvo com sucesso!</p>}
    </form>}
  </section>;
}