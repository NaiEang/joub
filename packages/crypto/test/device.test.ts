import { beforeEach, describe, expect, it } from 'vitest';
import { Device } from '../src/index.ts';

let dara: Device;
let sreyleak: Device;

beforeEach(async () => {
  dara = await Device.create('dara');
  sreyleak = await Device.create('sreyleak');
  await dara.startChat('sreyleak', sreyleak.publicBundle());
});

describe('private chat', () => {
  it('sends a locked message and a reply', async () => {
    const hello = await dara.lock('sreyleak', 'Exam notes at 7? ជួបគ្នា');
    expect(hello.kind).toBe('first');
    expect(await sreyleak.unlock('dara', hello)).toBe('Exam notes at 7? ជួបគ្នា');

    const reply = await sreyleak.lock('dara', 'Yes, see you there');
    expect(await dara.unlock('sreyleak', reply)).toBe('Yes, see you there');
    expect((await dara.lock('sreyleak', 'Great')).kind).toBe('normal');
  });

  it('has no readable text in what the server receives', async () => {
    const message = await dara.lock('sreyleak', 'my secret plan');
    expect(Buffer.from(message.body, 'base64').toString('utf8')).not.toContain('secret');
  });

  it('locks the same text differently every time', async () => {
    const a = await dara.lock('sreyleak', 'same text');
    const b = await dara.lock('sreyleak', 'same text');
    expect(a.body).not.toBe(b.body);
  });

  it('cannot be opened by another student', async () => {
    const vichea = await Device.create('vichea');
    const message = await dara.lock('sreyleak', 'only for Sreyleak');
    await expect(vichea.unlock('dara', message)).rejects.toThrow();
  });

  it('refuses a message that was changed on the way', async () => {
    const message = await dara.lock('sreyleak', 'pay 10 dollars');
    const bytes = Buffer.from(message.body, 'base64');
    bytes[bytes.length - 12]! ^= 1;
    await expect(sreyleak.unlock('dara', { ...message, body: bytes.toString('base64') })).rejects.toThrow();
  });

  it('refuses the same message sent twice', async () => {
    const message = await dara.lock('sreyleak', 'once only');
    await sreyleak.unlock('dara', message);
    await expect(sreyleak.unlock('dara', message)).rejects.toThrow();
  });
});

describe('fake identity', () => {
  it('shows both people the same safety code', async () => {
    await sreyleak.unlock('dara', await dara.lock('sreyleak', 'hi'));
    const code = await dara.safetyCode('sreyleak');
    expect(code).toMatch(/^(\d{5} ){11}\d{5}$/);
    expect(await sreyleak.safetyCode('dara')).toBe(code);
  });

  it('refuses a new key for someone we already know', async () => {
    const attacker = await Device.create('sreyleak');
    await expect(dara.startChat('sreyleak', attacker.publicBundle())).rejects.toThrow();
  });

  it('refuses a key bundle with a wrong signature', async () => {
    const vichea = await Device.create('vichea');
    const bundle = vichea.publicBundle();
    bundle.signedPreKey.signature = sreyleak.publicBundle().signedPreKey.signature;
    await expect(dara.startChat('vichea', bundle)).rejects.toThrow();
  });
});
