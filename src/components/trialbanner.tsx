import { useEffect, useState } from 'react';

export interface TrialInfo {
  active: boolean;
  used: boolean;
  remainingSeconds: number;
  startedAt: string | null;
  expiresAt: string | null;
}

interface TrialBannerProps {
  trial?: TrialInfo | null;
  isVip?: boolean;
  walletBalance?: number;
  onRechargeClick?: () => void;
}

function formatHMS(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

export function TrialBanner({
  trial,
  isVip,
  walletBalance = 0,
  onRechargeClick,
}: TrialBannerProps) {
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
      setSecondsLeft((prev) => {
        if (trial.expiresAt) return computeRemaining();
        return Math.max(0, prev - 1);
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [trial?.active, trial?.expiresAt, trial?.remainingSeconds]);

  if (isVip || !trial) return null;

  // 1) Teste de 24h ativo
  if (trial.active && secondsLeft > 0) {
    return (
      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-[#111114] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Teste Grátis de 24h Ativo
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Uso liberado sem descontar da Carteira José (R$ 0,00).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-[#D4AF37]/30 bg-black/50 px-3 py-1.5 sm:self-auto">
          <span className="text-[11px] text-zinc-400">Restam</span>
          <span className="font-mono text-sm font-bold tabular-nums text-[#D4AF37]">
            {formatHMS(secondsLeft)}
          </span>
        </div>
      </div>
    );
  }

  // 2) Teste encerrado e sem saldo
  if (trial.used && Number(walletBalance) <= 0) {
    return (
      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#111114] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#D4AF37]">
            Seu teste grátis de 24h encerrou
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">
            Recarregue a Carteira José para manter o atendimento automático ativo.
          </p>
        </div>
        {onRechargeClick && (
          <button
            type="button"
            onClick={onRechargeClick}
            className="self-start rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-black transition hover:brightness-110 sm:self-auto"
          >
            Recarregar Carteira
          </button>
        )}
      </div>
    );
  }

  // 3) Novo revendedor (ainda não conectou o WhatsApp)
  if (!trial.used) {
    return (
      <div className="mb-3 rounded-xl border border-zinc-800 bg-[#111114] px-4 py-2.5 text-xs text-zinc-300">
        ⏱️ Você tem <strong className="text-[#D4AF37]">24h grátis</strong> liberadas assim que conectar seu WhatsApp.
      </div>
    );
  }

  return null;
}
