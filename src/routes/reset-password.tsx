import { createFileRoute,redirect } from '@tanstack/react-router';
import { joseHead } from '@/lib/jose-head';
export const Route=createFileRoute('/reset-password')({head:()=>joseHead('Acesso NATV','O acesso ao José agora utiliza a chave de API do seu painel NATV.'),beforeLoad:()=>{throw redirect({to:'/auth',replace:true});}});
