import { createFileRoute } from '@tanstack/react-router';

// Public hosting entry point; the same handler verifies the NATV credential.
export const Route = createFileRoute('/api/public/auth/natv-login')({
  server: { handlers: { POST: async ({ request }) => {
    const { handleNatvLogin } = await import('@/lib/natv-login.server');
    return handleNatvLogin(request);
  } } },
});