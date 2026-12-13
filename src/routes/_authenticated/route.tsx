import { createFileRoute,Outlet,redirect } from '@tanstack/react-router';
import { readJoseSession, JOSE_AUTH_EVENT } from '@/lib/jose-session';
import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
export const Route=createFileRoute('/_authenticated')({ssr:false,beforeLoad:()=>{if(!readJoseSession())throw redirect({to:'/auth'});},component:AuthenticatedLayout});
function AuthenticatedLayout() {
  const router = useRouter();
  useEffect(() => {
    const sync = () => { void router.invalidate(); };
    window.addEventListener('storage', sync);
    window.addEventListener(JOSE_AUTH_EVENT, sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener(JOSE_AUTH_EVENT, sync); };
  }, [router]);
  return <Outlet/>;
}
