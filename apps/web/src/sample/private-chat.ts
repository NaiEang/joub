import type { Device } from '@joub/crypto';
import { me, type FriendId } from './data.ts';

export interface SampleChat { safetyCode: string; send: (text: string) => Promise<void> }

const chats = new Map<FriendId, Promise<SampleChat>>();

/**
 * Real encryption with a sample friend: both devices live in this browser tab.
 * Week 2 replaces this file with the saved keys and the live connection.
 */
export function openSampleChat(friend: FriendId): Promise<SampleChat> {
  let chat = chats.get(friend);
  if (!chat) {
    chat = start(friend);
    chat.catch(() => chats.delete(friend));
    chats.set(friend, chat);
  }
  return chat;
}

async function start(friend: FriendId): Promise<SampleChat> {
  const { Device: Create } = await import('@joub/crypto');
  const [mine, theirs]: Device[] = await Promise.all([Create.create(me.id), Create.create(friend)]);
  await theirs!.unlock(me.id, await mine!.startChat(friend, await theirs!.newKeyPackage()));
  return {
    safetyCode: await mine!.safetyCode(friend),
    send: async (text) => {
      const received = await theirs!.unlock(me.id, await mine!.lock(friend, text));
      if (received !== text) throw new Error('The message did not arrive correctly');
    },
  };
}
