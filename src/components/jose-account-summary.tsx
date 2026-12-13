import { Coins, Users, Wallet } from 'lucide-react';
import { useJose } from './jose-provider';
import { useWallet } from '@/hooks/use-wallet';
import { walletCaption } from '@/lib/natv-auth';

export function JoseAccountSummary() {
  const { user, account, accountError, clients } = useJose();
  const wallet = useWallet();
  if (!user) return null;

  const isNotifiqueOnly = Boolean(
    user.gestor_provider === 'notifique' && !user.has_sigma_token && !user.has_natv_key
  );
  const balance = wallet.data ? wallet.data.balance_cents / 100 : account?.wallet_balance ?? 0;

  return (
    <div className="reseller-summary" aria-label="Resumo da revenda">
      <strong className="reseller-name">
        {account?.name || 'Minha revenda'}
        {accountError && <span role="status">Não foi possível atualizar o painel.</span>}
      </strong>
      <div className="reseller-credit">
        <Coins size={16} />
        <div>
          <span>{isNotifiqueOnly ? 'Integração' : 'Créditos Sigma'}</span>
          <strong>
            {isNotifiqueOnly
              ? 'Notifique'
              : account
                ? account.natv_credits.toLocaleString('pt-BR')
                : '—'}
          </strong>
        </div>
      </div>
      <div className="reseller-credit">
        <Users size={16} />
        <div>
          <span>Clientes Ativos</span>
          <strong>{clients.length}</strong>
        </div>
      </div>
      <div className={`reseller-wallet ${account?.is_vip ? 'text-gold' : ''}`}>
        <Wallet size={16} />
        <div>
          <span>Carteira Sérgio</span>
          <strong>{account ? walletCaption({ ...account, wallet_balance: balance }) : '—'}</strong>
        </div>
      </div>
    </div>
  );
}