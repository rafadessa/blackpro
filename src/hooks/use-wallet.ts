import {useQuery} from '@tanstack/react-query';
import {useJose} from '@/components/jose-provider';
export function useWallet(){const {user,account}=useJose();return useQuery({queryKey:['wallet',user?.id,account?.wallet_balance],enabled:!!user,queryFn:()=>account ? {balance_cents:Math.round(account.wallet_balance*100),recharged_cents:null} : null});}