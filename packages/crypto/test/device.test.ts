import type { EncryptedMessage } from '@joub/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { Device } from '../src/index.ts';

let dara: Device;
let sreyleak: Device;
let invite: EncryptedMessage;

beforeEach(async () => {
  dara = await Device.create('dara');
  sreyleak = await Device.create('sreyleak');
  invite = await dara.startChat('sreyleak', await sreyleak.newKeyPackage());
  await sreyleak.unlock('dara', invite);
});

const change = (m: EncryptedMessage, fromEnd: number): EncryptedMessage => {
  const bytes = Uint8Array.from(atob(m.body), (c) => c.charCodeAt(0));
  bytes[bytes.length - fromEnd]! ^= 1;
  return { ...m, body: btoa(String.fromCharCode(...bytes)) };
};

describe('private chat', () => {
  it('sends a locked message and a reply', async () => {
    expect(await sreyleak.unlock('dara', await dara.lock('sreyleak', 'Exam notes at 7? ជួបគ្នា'))).toBe('Exam notes at 7? ជួបគ្នា');
    expect(await dara.unlock('sreyleak', await sreyleak.lock('dara', 'Yes, see you there'))).toBe('Yes, see you there');
  });

  it('has no readable text or names in what the server receives', async () => {
    const seen = atob((await dara.lock('sreyleak', 'my secret plan')).body);
    expect(seen).not.toContain('secret');
    expect(seen).not.toContain('dara');
  });

  it('locks the same text differently every time', async () => {
    expect((await dara.lock('sreyleak', 'same')).body).not.toBe((await dara.lock('sreyleak', 'same')).body);
  });

  it('keeps messages correct when many are sent at once', async () => {
    const texts = Array.from({ length: 20 }, (_, i) => `message ${i}`);
    const locked = await Promise.all(texts.map((t) => dara.lock('sreyleak', t)));
    expect(new Set(locked.map((m) => m.body)).size).toBe(20);
    // the internet may deliver them in another order
    const read = await Promise.all(locked.reverse().map((m) => sreyleak.unlock('dara', m)));
    expect(read.reverse()).toEqual(texts);
  });

  it('cannot be opened by another student', async () => {
    const vichea = await Device.create('vichea');
    await vichea.unlock('dara', await (await Device.create('dara')).startChat('vichea', await vichea.newKeyPackage()));
    await expect(vichea.unlock('dara', await dara.lock('sreyleak', 'only for Sreyleak'))).rejects.toThrow();
    await expect((await Device.create('vichea')).unlock('dara', invite)).rejects.toThrow('not for this device');
  });

  it('refuses a message that was changed on the way, and still works after', async () => {
    const message = await dara.lock('sreyleak', 'pay 10 dollars');
    await expect(sreyleak.unlock('dara', change(message, 12))).rejects.toThrow();
    expect(await sreyleak.unlock('dara', message)).toBe('pay 10 dollars');
  });

  it('refuses the same message or invite sent twice', async () => {
    const message = await dara.lock('sreyleak', 'once only');
    await sreyleak.unlock('dara', message);
    await expect(sreyleak.unlock('dara', message)).rejects.toThrow();
    await expect(sreyleak.unlock('dara', invite)).rejects.toThrow();
  });
});

describe('fake identity', () => {
  it('shows both people the same safety code', async () => {
    const code = await dara.safetyCode('sreyleak');
    expect(code).toMatch(/^(\d{5} ){11}\d{5}$/);
    expect(await sreyleak.safetyCode('dara')).toBe(code);
  });

  it('shows different codes if the server swapped the keys', async () => {
    const fakeSreyleak = await Device.create('sreyleak');
    const victim = await Device.create('dara');
    await victim.startChat('sreyleak', await fakeSreyleak.newKeyPackage());
    expect(await victim.safetyCode('sreyleak')).not.toBe(await dara.safetyCode('sreyleak'));
  });

  it('refuses a new key for someone we already know', async () => {
    const attacker = await Device.create('dara');
    const fake = await attacker.startChat('sreyleak', await sreyleak.newKeyPackage());
    await expect(sreyleak.unlock('dara', fake)).rejects.toThrow();
  });

  it('refuses keys that belong to someone else', async () => {
    const vichea = await Device.create('vichea');
    await expect(vichea.startChat('dara', await sreyleak.newKeyPackage())).rejects.toThrow('someone else');
  });

  it('refuses an invite that pretends to be from another person', async () => {
    const vichea = await Device.create('vichea');
    const fake = await vichea.startChat('sreyleak', await sreyleak.newKeyPackage());
    await expect(sreyleak.unlock('bopha', fake)).rejects.toThrow('someone else');
  });

  it('refuses public keys with a wrong signature', async () => {
    const vichea = await Device.create('vichea');
    const keys = change({ kind: 'invite', body: await vichea.newKeyPackage() }, 5).body;
    await expect(dara.startChat('vichea', keys)).rejects.toThrow();
  });
});
