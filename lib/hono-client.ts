import type { MainAppType } from '@/app/api/[[...route]]/route';
import { hc } from 'hono/client';

// In the browser use a relative URL so cookies are sent correctly.
// On the server use the absolute URL from env.
const baseUrl = typeof window !== 'undefined' ? '' : process.env.BETTER_AUTH_URL;

export const client = hc<MainAppType>(baseUrl || '', {
  init: { credentials: 'include' },
});
