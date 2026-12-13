import { createFileRoute } from '@tanstack/react-router';
import { JoseShell } from '@/components/jose-shell';
import { JoseLiveChat } from '@/components/jose-live-chat';
import { joseHead } from '@/lib/jose-head';

export const Route = createFileRoute('/_authenticated/conversas')({
  head: () =>
    joseHead(
      'Conversas',
      'Acompanhe o atendimento do Sérgio e responda aos seus clientes no WhatsApp.'
    ),
  component: Conversations,
});

function Conversations() {
  return (
    <JoseShell>
      <JoseLiveChat />
    </JoseShell>
  );
}