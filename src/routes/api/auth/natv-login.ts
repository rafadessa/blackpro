import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/auth/natv-login')({
  server: { handlers: { POST: async ({ request }) => {
    const { handleNatvLogin } = await import('@/lib/natv-login.server');
    return handleNatvLogin(request);
  } } },
});