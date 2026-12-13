import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/reseller/watch-hub')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleWatchHubPost } = await import('@/lib/watch-hub.server');
        return handleWatchHubPost(request);
      },
    },
  },
});