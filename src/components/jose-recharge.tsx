import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, ArrowUpRight, Copy, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useJose } from './jose-provider';
import { money } from '@/lib/jose-data';
import { toast } from 'sonner';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

export function JoseRecharge({ className = '' }: { className?: string }) {
  const jose = useJose() as any;
  const user = jose?.user;
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(50);
  const [pending, setPending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [pix, setPix] = useState<{ code: string; image: string } | null>(null);
  const queryClient = useQueryClient();

  const getToken = () =>
    jose?.token ||
    localStorage.getItem('jose_token') ||
    localStorage.getItem('token') ||
    '';

  async function generate() {
    setPending(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/wallet/recharge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível gerar o Pix.');
      if (!data.pix_copia_e_cola) throw new Error('Mercado Pago não retornou o Pix.');
      setPix({ code: data.pix_copia_e_cola, image: data.qr_code_base64 || '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar Pix.');
    } finally {
      setPending(false);
    }
  }

  async function refreshBalance() {
    setChecking(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ['wallet'] });
      if (typeof jose?.refresh === 'function') await jose.refresh();
      toast.success('Saldo atualizado!');
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <Button
        className={className || 'brand-button'}
        onClick={() => {
          setOpen(true);
          setPix(null);
          setError('');
        }}
      >
        <Plus size={15} />
        Recarregar
        <ArrowUpRight size={14} />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="modal-panel">
          <DialogHeader>
            <DialogTitle>Recarregar carteira</DialogTitle>
            <DialogDescription>
              Pix pelo Mercado Pago. O saldo é liberado após a confirmação.
            </DialogDescription>
          </DialogHeader>

          {!user ? (
            <>
              <p className="form-note">Entre na sua conta para recarregar.</p>
              <Button className="brand-button" asChild>
                <Link to="/auth">
                  Entrar na conta
                  <ArrowUpRight />
                </Link>
              </Button>
            </>
          ) : pix ? (
            <>
              <div className="qr-area">
                {pix.image && (
                  <img
                    src={`data:image/png;base64,${pix.image}`}
                    alt="QR Code Pix"
                  />
                )}
                <span>Aguardando pagamento</span>
              </div>
              <Input readOnly aria-label="Pix Copia e Cola" value={pix.code} />
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(pix.code);
                    toast.success('Pix copiado.');
                  } catch {
                    toast.error('Selecione o código para copiar.');
                  }
                }}
              >
                <Copy />
                Copiar código Pix
              </Button>
              <Button
                className="brand-button"
                onClick={refreshBalance}
                disabled={checking}
              >
                <RefreshCw className={checking ? 'animate-spin' : ''} />
                {checking ? 'Atualizando...' : 'Já paguei'}
              </Button>
            </>
          ) : (
            <>
              <div className="amount-options">
                {[25, 50, 100].map((v) => (
                  <Button
                    key={v}
                    variant={amount === v ? 'active' : 'outline'}
                    className={amount === v ? 'brand-button' : undefined}
                    onClick={() => setAmount(v)}
                  >
                    {money(v)}
                  </Button>
                ))}
              </div>
              <div className="form-field">
                <label htmlFor="recharge-amount">Valor da recarga</label>
                <Input
                  id="recharge-amount"
                  type="number"
                  step="0.01"
                  value={amount}
                  min="5"
                  max="10000"
                  onChange={(e) => setAmount(Number(e.target.value))}
                />
              </div>
              <Button
                className="brand-button"
                onClick={generate}
                disabled={pending || amount < 5}
              >
                {pending ? 'Gerando Pix...' : 'Gerar Pix'}
                <ArrowUpRight />
              </Button>
              {error && (
                <p role="alert" className="error-text">
                  {error}
                </p>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}