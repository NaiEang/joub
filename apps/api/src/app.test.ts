import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from './app.ts';

const env = (databaseWorks = true) => ({
  DB: { prepare: () => ({ first: async () => { if (!databaseWorks) throw new Error('secret database detail'); return { n: 0 }; } }) },
  FILES: { head: async () => null },
  INBOX: { idFromName: () => 'id', get: () => ({ ping: async () => 'pong' }) },
});

afterEach(() => vi.restoreAllMocks());

describe('GET /api/health', () => {
  it('says ok when every part works', async () => {
    const res = await app.request('/api/health', {}, env());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, checks: { database: true, files: true, liveChat: true } });
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('names the broken part without leaking details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await app.request('/api/health', {}, env(false));
    const text = await res.text();
    expect(res.status).toBe(503);
    expect(JSON.parse(text).checks.database).toBe(false);
    expect(text).not.toContain('secret');
  });
});

it('returns 404 for unknown API addresses', async () => {
  expect((await app.request('/api/nope', {}, env())).status).toBe(404);
});
