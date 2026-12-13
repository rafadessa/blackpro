import { type ReactNode } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  Sparkles,
  Wallet,
  Info,
  Zap,
  MessageCircle,
} from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useJose } from './jose-provider';
import { JoseRecharge } from './jose-recharge';
import { useWallet } from '@/hooks/use-wallet';
import { type Period, periodValues, initials, type Conversation } from '@/lib/jose-data';

function formatCurrentDatePt(): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  return formatted.replace(' de ', ' de ');
}

export function PageHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">
          <Sparkles size={12} /> SUA REVENDA, EM MOVIMENTO
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children ?? (
        <span className="date-label">
          <CalendarDays size={13} />
          {formatCurrentDatePt()}
        </span>
      )}
    </div>
  );
}

export function PeriodTabs({
  value,
  onChange,
}: {
  value: Period;
  onChange: (period: Period) => void;
}) {
  return (
    <div className="dashboard-toolbar">
      <div className="period-tabs" aria-label="Período">
        {(Object.keys(periodValues) as Period[]).map((period) => (
          <Button
            key={period}
            variant={value === period ? 'active' : 'filter'}
            aria-pressed={value === period}
            onClick={() => onChange(period)}
          >
            {period}
          </Button>
        ))}
      </div>
      <span className="live-caption">
        <i />
        Tudo em um só lugar
      </span>
    </div>
  );
}

export function RechargeButton({ className = '' }: { className?: string }) {
  return <JoseRecharge className={`brand-button ${className}`.trim()} />;
}

export function WalletPanel() {
  const { demo } = useJose();
  const wallet = useWallet();

  return (
    <section className="panel wallet-panel">
      <div className="panel-title">
        <Wallet size={16} />
        Carteira Sérgio
        <Info className="info-icon" />
      </div>
      <span className="balance-label">SALDO DISPONÍVEL</span>
      <div className="money-value">
        <small>R$</small>
        {demo
          ? '34,88'
          : ((wallet.data?.balance_cents ?? 0) / 100).toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
            })}
      </div>
      <p className="runway">
        {demo ? (
          <>
            <strong>~12 dias de fôlego</strong>
            <br />
            no ritmo atual da sua operação
          </>
        ) : (
          'Sua carteira está pronta para começar.'
        )}
      </p>
      <div className="progress-track">
        <div className="progress-fill" />
      </div>
      <RechargeButton className="recharge-btn" />
    </section>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  return (
    <span
      className={`stage ${
        stage === 'TESTE'
          ? 'test'
          : stage.includes('VOCÊ') || stage.includes('AJUDA')
            ? 'waiting'
            : stage === 'LINK'
              ? 'link'
              : ''
      }`}
    >
      {stage.includes('VOCÊ') && <span>●</span>}
      {stage}
    </span>
  );
}

export function ConversationRow({
  conversation,
  compact = false,
}: {
  conversation: Conversation;
  compact?: boolean;
}) {
  return (
    <Link to="/conversas/$id" params={{ id: conversation.id }} className="inbox-row">
      <span className={`avatar avatar-${conversation.id}`}>{initials(conversation.name)}</span>
      <div className="chat-summary">
        <div className="chat-name">
          <strong>{conversation.name}</strong>
          <time>{conversation.time}</time>
        </div>
        <p>{conversation.preview}</p>
        <StageBadge stage={conversation.stage} />
        {!conversation.ai_paused && (
          <span className="ai-active">
            <Zap size={9} />
            Sérgio ativo
          </span>
        )}
      </div>
      {!compact && <ArrowUpRight size={14} className="text-muted-foreground" />}
    </Link>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <MessageCircle size={33} />
      <h2>{title}</h2>
      <p>{text}</p>
      <Button variant="outline" asChild>
        <Link to="/canais">
          Conectar canais
          <ArrowUpRight />
        </Link>
      </Button>
    </div>
  );
}