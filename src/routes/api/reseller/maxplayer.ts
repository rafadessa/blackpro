import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/reseller/maxplayer')({
  server: { handlers: {
    GET: async ({ request }) => { const { handleMaxPlayerRequest } = await import('@/lib/maxplayer.server'); return handleMaxPlayerRequest(request); },
    POST: async ({ request }) => { const { handleMaxPlayerRequest } = await import('@/lib/maxplayer.server'); return handleMaxPlayerRequest(request); },
  } },
});