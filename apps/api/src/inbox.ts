import { DurableObject } from 'cloudflare:workers';
import type { Env } from './app.ts';

/**
 * One Inbox per student. Week 2: hold the student's WebSocket here, pass on locked
 * messages, and keep them until the student is online.
 * It must only ever handle EncryptedMessage, never readable text.
 */
export class Inbox extends DurableObject<Env> {
  async ping() { return 'pong'; }
}
