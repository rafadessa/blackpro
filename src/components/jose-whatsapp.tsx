import { useState, useEffect, useCallback } from 'react';
import { Link } from '@tanstack/react-router';
import { Radio, QrCode, RefreshCw, ArrowUpRight, Headphones, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useJose } from './jose-provider';
import { whatsappQrSource } from '@/lib/jose-integrations';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

type BotChannel = 'sales' | 'support';

type ChannelState = {
  connected: boolean;
  qr: string | null;
  waiting: boolean;
  pending: boolean;
  error: string;
};

const initialState: ChannelState = {
  connected: false,
  qr: null,
  waiting: false,
  pending: false,
  error: '',
};

export function JoseWhatsApp() {
  const { user, token } = useJose();
  const [sales, setSales] = useState<ChannelState>(initialState);
  const [support, setSupport] = useState<ChannelState>(initialState);

  const checkStatus = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();

      setSales((prev) => ({
        ...prev,
        connected: Boolean(data.sales),
        qr: data.sales ? null : prev.qr,
        waiting: data.sales ? false : prev.waiting,
      }));
      setSupport((prev) => ({
        ...prev,
        connected: Boolean(data.support),
        qr: data.support ? null : prev.qr,
        waiting: data.support ? false : prev.waiting,
      }));
    } catch {
      // mantém estado atual em caso de falha temporária
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    void checkStatus();
  }, [token, checkStatus]);

  // Atualiza automaticamente a cada 5s enquanto aguarda leitura do QR Code
  useEffect(() => {
    if (!token || (!sales.waiting && !support.waiting)) return;
    const timer = setInterval(() => {
      void checkStatus();
    }, 5000);
    return () => clearInterval(timer);
  }, [token, sales.waiting, support.waiting, checkStatus]);

  async function generate(type: BotChannel) {
    const current = type === 'sales' ? sales : support;
    const setState = type === 'sales' ? setSales : setSupport;

    if (current.pending || !token) return;

    setState((prev) => ({ ...prev, pending: true, error: '' }));
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Não foi possível gerar o QR Code.');
      }

      const image = whatsappQrSource(result.qr_code_base64);
      setState((prev) => ({ ...prev, qr: image, waiting: true, pending: false, error: '' }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        pending: false,
        error: err instanceof Error ? err.message : 'Não foi possível gerar o QR Code.',
      }));
    }
  }

  if (!user) {
    return (
      <>
        <div className="connection-card">
          <div className="connection-symbol">
            <Radio size={21} />
          </div>
          <div>
            <h2>WhatsApp da revenda</h2>
            <p>Evolution API · canais de atendimento</p>
          </div>
          <span className="text-muted-foreground text-xs">Desconectado</span>
        </div>
        <p className="form-note mb-5">
          Entre na sua conta para conectar os números de WhatsApp da sua revenda.
        </p>
        <Button className="brand-button" asChild>
          <Link to="/auth">
            Entrar e conectar
            <ArrowUpRight />
          </Link>
        </Button>
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* Canal 1: WhatsApp Vendas */}
      <div>
        <div className="connection-card">
          <div className="connection-symbol">
            <Radio size={21} />
          </div>
          <div>
            <h2>WhatsApp Vendas</h2>
            <p>Sérgio Vendas · testes, planos e follow-up</p>
          </div>
          <span className={sales.connected ? 'success-text text-xs' : 'text-muted-foreground text-xs'}>
            {sales.connected ? 'Conectado' : sales.waiting ? 'Aguardando leitura' : 'Desconectado'}
          </span>
        </div>

        {sales.connected ? (
          <p className="success-text text-sm">
            <CheckCircle2 size={15} className="inline mr-2" />
            WhatsApp de Vendas conectado e atendendo.
          </p>
        ) : (
          <>
            <Button className="brand-button" disabled={sales.pending} onClick={() => generate('sales')}>
              {sales.pending ? <RefreshCw className="animate-spin" /> : <QrCode />}
              {sales.pending
                ? 'Gerando QR Code...'
                : sales.qr
                ? 'Atualizar QR Code (Vendas)'
                : 'Gerar QR Code de Vendas'}
            </Button>

            {sales.qr && (
              <div className="qr-area">
                <img src={sales.qr} alt="QR Code para conectar WhatsApp de Vendas" />
                <span>Aguardando leitura do QR Code (Vendas)</span>
              </div>
            )}
            {sales.waiting && !sales.qr && (
              <p className="form-note mt-5">
                A instância de vendas está sendo preparada. Toque em gerar novamente para buscar o QR Code.
              </p>
            )}
          </>
        )}
        {sales.error && (
          <p className="error-text mt-4" role="alert">
            {sales.error}
          </p>
        )}
      </div>

      <hr className="border-border" />

      {/* Canal 2: WhatsApp Suporte */}
      <div>
        <div className="connection-card">
          <div className="connection-symbol">
            <Headphones size={21} />
          </div>
          <div>
            <h2>WhatsApp Suporte</h2>
            <p>Sérgio Suporte · status Sigma, travamentos e erros</p>
          </div>
          <span className={support.connected ? 'success-text text-xs' : 'text-muted-foreground text-xs'}>
            {support.connected ? 'Conectado' : support.waiting ? 'Aguardando leitura' : 'Desconectado'}
          </span>
        </div>

        {support.connected ? (
          <p className="success-text text-sm">
            <CheckCircle2 size={15} className="inline mr-2" />
            WhatsApp de Suporte conectado e atendendo.
          </p>
        ) : (
          <>
            <Button variant="outline" disabled={support.pending} onClick={() => generate('support')}>
              {support.pending ? <RefreshCw className="animate-spin" /> : <QrCode />}
              {support.pending
                ? 'Gerando QR Code...'
                : support.qr
                ? 'Atualizar QR Code (Suporte)'
                : 'Gerar QR Code de Suporte'}
            </Button>

            {support.qr && (
              <div className="qr-area">
                <img src={support.qr} alt="QR Code para conectar WhatsApp de Suporte" />
                <span>Aguardando leitura do QR Code (Suporte)</span>
              </div>
            )}
            {support.waiting && !support.qr && (
              <p className="form-note mt-5">
                A instância de suporte está sendo preparada. Toque em gerar novamente para buscar o QR Code.
              </p>
            )}
          </>
        )}
        {support.error && (
          <p className="error-text mt-4" role="alert">
            {support.error}
          </p>
        )}
      </div>
    </div>
  );
}