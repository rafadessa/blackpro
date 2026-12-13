import { createFileRoute } from '@tanstack/react-router';
import { JoseShell } from '@/components/jose-shell';
import { JoseLiveChat } from '@/components/jose-live-chat';
import { joseHead } from '@/lib/jose-head';
export const Route = createFileRoute('/_authenticated/conversas_/$id')({ head: () => joseHead('Atendimento ao vivo', 'Converse com seu cliente no WhatsApp e controle o atendimento por IA do José.'), component: Chat });
function Chat() {
  const { id } = Route.useParams();
  return <JoseShell><JoseLiveChat leadId={id}/></JoseShell>;
}