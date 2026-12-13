import { createFileRoute } from '@tanstack/react-router';
import { JoseShell } from '@/components/jose-shell';
import { PageHeading } from '@/components/jose-common';
import { JoseConnections } from '@/components/jose-connections';
import { joseHead } from '@/lib/jose-head';
export const Route=createFileRoute('/_authenticated/canais')({head:()=>joseHead('Canais','Conecte seu painel NATV e seu número de WhatsApp ao José.'),component:Channels});
function Channels(){return <JoseShell><PageHeading title="Conectado ao seu negócio." subtitle="Seu painel e seu WhatsApp, trabalhando juntos."/><JoseConnections/></JoseShell>;}
