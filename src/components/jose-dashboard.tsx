import { useState, useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import {
  Trophy,
  ArrowUpRight,
  Users,
  FlaskConical,
  TrendingUp,
  RefreshCw,
  Coins,
  Check,
  ShoppingBag,
  MessageCircle,
  CircleCheck,
  Sparkles,
  Clock,
  AlertTriangle,
  Bell,
} from 'lucide-react';
import { PageHeading, PeriodTabs, WalletPanel, ConversationRow } from './jose-common';
import { useJose } from './jose-provider';
import { JoseMark } from './jose-brand';
import { apps, periodValues, money, type Period } from '@/lib/jose-data';
import { getNatvStatus } from '@/lib/natv.functions';

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  'https://bot-streaming-bot-sigma-apii.celuyv.easypanel.host'
).replace(/\/$/, '');

interface TrialInfo {
  active: boolean;
  used: boolean;
  remainingSeconds: number;
  startedAt: string | null;
  expiresAt: string | null;
}

function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

function TrialStatusBanner({
  trial,
  isVip,
  walletBalance,
}: {
  trial?: TrialInfo | null;
  isVip?: boolean;
  walletBalance: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!trial?.active) return 0;
    if (trial.expiresAt) {
      return Math.max(0, Math.floor((new Date(trial.expiresAt).getTime() - Date.now()) / 1000));
    }
    return trial.remainingSeconds || 0;
  });

  useEffect(() => {
    if (!trial?.active) {
      setSecondsLeft(0);
      return;
    }

    const computeRemaining = () => {
      if (trial.expiresAt) {
        return Math.max(0, Math.floor((new Date(trial.expiresAt).getTime() - Date.now()) / 1000));
      }
      return Math.max(0, trial.remainingSeconds || 0);
    };

    setSecondsLeft(computeRemaining());

    const timer = setInterval(() => {
      setSecondsLeft(() => {
        if (trial.expiresAt) return computeRemaining();
        return Math.max(0, secondsLeft - 1);
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [trial?.active, trial?.expiresAt, trial?.remainingSeconds, secondsLeft]);

  if (isVip || !trial) return null;

  if (trial.active && secondsLeft > 0) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '14px 16px',
          borderColor: 'rgba(5, 150, 105, 0.35)',
          background: 'linear-gradient(to right, rgba(5, 150, 105, 0.08), #FFFFFF)',
        }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-emerald-500/15 p-2 text-emerald-600">
            <Clock size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Teste Grátis de 24h Ativo
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Atendimento e testes liberados sem descontar da Carteira Sérgio.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 sm:self-auto">
          <span className="text-[11px] text-muted-foreground">Restam</span>
          <span className="font-mono text-sm font-bold tabular-nums text-blue-700">
            {formatHMS(secondsLeft)}
          </span>
        </div>
      </section>
    );
  }

  if (trial.used && walletBalance <= 0) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '14px 16px',
          borderColor: 'rgba(37, 99, 235, 0.35)',
          background: 'linear-gradient(to right, rgba(37, 99, 235, 0.06), #FFFFFF)',
        }}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-lg bg-blue-500/15 p-2 text-blue-600">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-blue-700">
              Seu teste grátis de 24h encerrou
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Adicione saldo na Carteira Sérgio abaixo para manter o atendimento automático ativo.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!trial.used) {
    return (
      <section
        className="panel mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        style={{
          padding: '12px 16px',
          borderColor: 'rgba(37, 99, 235, 0.25)',
        }}
      >
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Clock size={15} className="shrink-0 text-blue-600" />
          <span>
            Você tem <strong className="text-blue-700">24h grátis</strong> liberadas assim que conectar seu WhatsApp