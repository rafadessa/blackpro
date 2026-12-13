import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/reseller/mercadopago')({
  server: { handlers: {
    GET: async ({ request }) => { const { handleResellerMercadoPagoRequest } = await import('@/lib/reseller-mercadopago.server'); return handleResellerMercadoPagoRequest(request); },
    POST: async ({ request }) => { const { handleResellerMercadoPagoRequest } = await import('@/lib/reseller-mercadopago.server'); return handleResellerMercadoPagoRequest(request); },
  } },
});