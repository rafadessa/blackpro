import { createFileRoute,useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowUpRight,Eye,EyeOff,LockKeyhole } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { JoseMark } from '@/components/jose-brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestNatvLogin } from '@/lib/natv-auth';
import { useJose } from '@/components/jose-provider';
import { joseHead } from '@/lib/jose-head';
export const Route=createFileRoute('/auth')({head:()=>joseHead('Entrar com NATV','Acesse sua revenda José usando sua chave de API NATV, sem e-mail ou senha.'),component:Auth});
function Auth(){
  const [apiKey,setApiKey]=useState(''); const [visible,setVisible]=useState(false);
  const [pending,setPending]=useState(false); const [error,setError]=useState('');
  const navigate=useNavigate(); const queryClient=useQueryClient(); const { user, login }=useJose();
  useEffect(()=>{if(user&&!pending)void navigate({to:'/',replace:true});},[user,pending,navigate]);
  async function submit(event:React.FormEvent){
    event.preventDefault();setPending(true);setError('');
    try {
      const result=await requestNatvLogin(apiKey);
      await queryClient.cancelQueries();queryClient.clear();
      login(result);
      setApiKey('');await navigate({to:'/',replace:true});
    }catch(err){setError(err instanceof Error?err.message:'Não foi possível acessar sua revenda.');}finally{setPending(false);}
  }
  return <div className="auth-layout"><div className="brand auth-brand"><JoseMark/><span>Jos<span className="gradient-text">é</span><sup>AI</sup></span></div><div className="auth-content"><h1>Sua revenda, no José.</h1><p>Entre com sua chave do painel NATV.</p><form onSubmit={submit}><div className="form-field"><label htmlFor="natv-api-key">Chave de API NATV</label><div className="relative"><Input id="natv-api-key" type={visible?'text':'password'} autoComplete="off" spellCheck={false} placeholder="Cole aqui sua chave de API do painel" required maxLength={2000} disabled={pending} value={apiKey} onChange={event=>setApiKey(event.target.value)} className="pr-12"/><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={()=>setVisible(!visible)} aria-label={visible?'Ocultar chave':'Mostrar chave'} title={visible?'Ocultar chave':'Mostrar chave'}>{visible?<EyeOff/>:<Eye/>}</Button></div></div><Button type="submit" disabled={pending||!apiKey.trim()}>{pending?'Validando chave...':'Entrar no Painel'}<ArrowUpRight/></Button>{error&&<p role="alert" className="error-text mt-4">{error}</p>}</form><p className="text-center text-muted-foreground text-xs mt-8"><LockKeyhole size={12} className="inline mr-1"/>Sua chave protegida. Sua revenda conectada.</p></div></div>;
}
