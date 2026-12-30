import { Device } from '@joub/crypto';

export interface EncryptionTest { sent: string; serverSees: string; received: string; safetyCode: string }

/** Setup check only: two test users in one tab. Delete it when real chat works. */
export async function testEncryption(message: string): Promise<EncryptionTest> {
  const sent = message.trim();
  if (!sent || sent.length > 500) throw new Error('Write 1 to 500 characters');
  const dara = await Device.create('dara');
  const sreyleak = await Device.create('sreyleak');
  await sreyleak.unlock('dara', await dara.startChat('sreyleak', await sreyleak.newKeyPackage()));
  const locked = await dara.lock('sreyleak', sent);
  const received = await sreyleak.unlock('dara', locked);
  const safetyCode = await dara.safetyCode('sreyleak');
  if (received === null || safetyCode !== await sreyleak.safetyCode('dara')) throw new Error('The test failed');
  return { sent, serverSees: locked.body, received, safetyCode };
}
