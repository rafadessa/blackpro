import { createFileRoute } from '@tanstack/react-router';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading } from '@/components/jose-common';
import { JoseConnections } from '@/components/jose-connections';
import { joseHead } from '@/lib/jose-head';
export const Route=createFileRoute('/_authenticated/setup')({head:()=>joseHead('Primeiros passos','Configure seu painel NATV e conecte o WhatsApp da sua revenda ao José.'),component:Setup});
function Setup(){return <JoseShell><PageHeading title="Vamos colocar o José para trabalhar." subtitle="Dois passos para conectar a sua operação."/><JoseConnections onboarding/></JoseShell>;}
