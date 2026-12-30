import type { HealthReport } from '@joub/shared';
import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { Inbox } from './inbox.ts';

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  INBOX: DurableObjectNamespace<Inbox>;
}

const works = async (name: string, check: () => Promise<unknown>) => {
  try {
    await check();
    return true;
  } catch (error) {
    console.error(`${name} check failed`, error); // details go to the log, never to the caller
    return false;
  }
};

export const app = new Hono<{ Bindings: Env }>().basePath('/api');
app.use(secureHeaders());

/** Shows whether every Cloudflare part is connected. */
app.get('/health', async (c) => {
  const [database, files, liveChat] = await Promise.all([
    works('database', () => c.env.DB.prepare('SELECT count(*) FROM users').first()),
    works('files', () => c.env.FILES.head('health-check')),
    works('live chat', () => c.env.INBOX.get(c.env.INBOX.idFromName('health-check')).ping()),
  ]);
  const ok = database && files && liveChat;
  return c.json<HealthReport>({ ok, checks: { database, files, liveChat } }, ok ? 200 : 503);
});

app.notFound((c) => c.json({ error: 'Not found' }, 404));
app.onError((error, c) => {
  console.error(error);
  return c.json({ error: 'Something went wrong' }, 500);
});
