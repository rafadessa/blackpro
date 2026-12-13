import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { JoseShell } from '@/components/jose-shell';
import { useJose } from '@/components/jose-provider';
import { PageHeading, RechargeButton } from '@/components/jose-common';
import { money } from '@/lib/jose-data';
import { joseHead } from '@/lib/jose-head';
import { useWallet } from '@/hooks/use-wallet';
import { ResellerDrePanel } from '@/components/ResellerDrePanel';

export const Route = createFileRoute('/_authenticated/carteira')({
  head: () =>
    joseHead(
      'Carteira',
      'Acompanhe seu lucro, saldo e consumo do José e recarregue via Pix.'
    ),
  component: Finance,
});

function Finance() {
  const { demo } = useJose();
  const wallet = useWallet();

  return (
    <JoseShell>
      <PageHeading
        title="Seu dinheiro, com clareza."
        subtitle="Cada venda conta. Cada centavo também."
      />

      <div className="finance-grid">
        <section className="panel">
          <div className="panel-title">
            <Wallet size={17} />
            Carteira Ativa
          </div>
          <div className="money-value">
            <small>R$</small>
            {demo
              ? '34,88'
              : ((wallet.data?.balance_cents ?? 0) / 100).toLocaleString(
                  'pt-BR',
                  { minimumFractionDigits: 2 }
                )}
          </div>
          <div className="wallet-details">
            {[
              {
                label: 'Recarregado no mês',
                value: demo ? 100 : (wallet.data?.recharged_cents ?? 0) / 100,
              },
              {
                label: 'Debitado no mês',
                value: demo ? 65.12 : 0,
              },
              {
                label: 'Consumo médio / dia',
                value: demo ? 2.9 : 0,
              },
              {
                label: 'Saldo disponível',
                value: demo ? 34.88 : (wallet.data?.balance_cents ?? 0) / 100,
              },
            ].map((item) => (
              <div key={item.label}>
                <label>{item.label}</label>
                <strong>{money(item.value)}</strong>
              </div>
            ))}
          </div>
          <RechargeButton className="w-full" />
        </section>
      </div>

      {/* DRE completa conectada ao /api/dre */}
      <ResellerDrePanel />
    </JoseShell>
  );
}