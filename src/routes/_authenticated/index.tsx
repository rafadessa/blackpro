import { createFileRoute } from "@tanstack/react-router";
import { JoseShell } from '@/components/jose-shell';
import { JoseDashboard } from '@/components/jose-dashboard';
import { joseHead } from '@/lib/jose-head';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/_authenticated/")({
  head: () =>
    joseHead(
      'Visão geral',
      'Acompanhe vendas, clientes, atendimento e saldo da sua revenda Sigma com o Sérgio.'
    ),
  component: Index,
});

function Index() {
  return (
    <JoseShell>
      <JoseDashboard />
    </JoseShell>
  );
}