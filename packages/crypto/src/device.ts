import {
  CiphertextMessageType, Fingerprint, IdentityKeyPair, KEMKeyPair, KEMPublicKey, KyberPreKeyRecord,
  PreKeyBundle, PreKeyRecord, PreKeySignalMessage, PrivateKey, ProtocolAddress, PublicKey,
  SignalMessage, SignedPreKeyRecord, processPreKeyBundle, signalDecrypt, signalDecryptPreKey, signalEncrypt,
} from '@signalapp/libsignal-client';
import { randomInt } from 'node:crypto';
import type { EncryptedMessage, KeyBundle } from '@joub/shared';
import { MemoryIdentities, MemoryKyberPreKeys, MemoryPreKeys, MemorySessions, MemorySignedPreKeys } from './store.ts';

const DEVICE_ID = 1;
const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const fromBase64 = (text: string) => new Uint8Array(Buffer.from(text, 'base64'));
const toBytes = (text: string) => new Uint8Array(Buffer.from(text, 'utf8'));

/** One user's laptop. Private keys stay inside this object. */
export class Device {
  readonly userId: string;
  #identity: IdentityKeyPair;
  #registrationId: number;
  #address: ProtocolAddress;
  #sessions = new MemorySessions();
  #identities: MemoryIdentities;
  #preKeys = new MemoryPreKeys();
  #signedPreKeys = new MemorySignedPreKeys();
  #kyberPreKeys = new MemoryKyberPreKeys();
  #bundle!: KeyBundle;

  private constructor(userId: string) {
    this.userId = userId;
    this.#identity = IdentityKeyPair.generate();
    this.#registrationId = randomInt(1, 16381);
    this.#address = ProtocolAddress.new(userId, DEVICE_ID);
    this.#identities = new MemoryIdentities(this.#identity.privateKey, this.#registrationId);
  }

  static async create(userId: string): Promise<Device> {
    const device = new Device(userId);
    await device.#makeKeys();
    return device;
  }

  async #makeKeys() {
    const now = Date.now();
    const sign = (key: Uint8Array) => this.#identity.privateKey.sign(new Uint8Array(key));

    const oneTime = PrivateKey.generate();
    await this.#preKeys.savePreKey(1, PreKeyRecord.new(1, oneTime.getPublicKey(), oneTime));

    const signed = PrivateKey.generate();
    const signedPublic = signed.getPublicKey();
    const signedSignature = sign(signedPublic.serialize());
    await this.#signedPreKeys.saveSignedPreKey(1, SignedPreKeyRecord.new(1, now, signedPublic, signed, signedSignature));

    const kyber = KEMKeyPair.generate();
    const kyberPublic = kyber.getPublicKey().serialize();
    const kyberSignature = sign(kyberPublic);
    await this.#kyberPreKeys.saveKyberPreKey(1, KyberPreKeyRecord.new(1, now, kyber, kyberSignature));

    this.#bundle = {
      registrationId: this.#registrationId,
      deviceId: DEVICE_ID,
      identityKey: toBase64(this.#identity.publicKey.serialize()),
      signedPreKey: { id: 1, publicKey: toBase64(signedPublic.serialize()), signature: toBase64(signedSignature) },
      kyberPreKey: { id: 1, publicKey: toBase64(kyberPublic), signature: toBase64(kyberSignature) },
      oneTimePreKey: { id: 1, publicKey: toBase64(oneTime.getPublicKey().serialize()) },
    };
  }

  /** Public keys only. Safe to upload. */
  publicBundle(): KeyBundle { return structuredClone(this.#bundle); }

  /** Use someone's public keys to start a private chat. Throws if a signature is wrong or their key changed. */
  async startChat(peerId: string, b: KeyBundle): Promise<void> {
    const bundle = PreKeyBundle.new(
      b.registrationId, b.deviceId,
      b.oneTimePreKey?.id ?? null,
      b.oneTimePreKey ? PublicKey.deserialize(fromBase64(b.oneTimePreKey.publicKey)) : null,
      b.signedPreKey.id, PublicKey.deserialize(fromBase64(b.signedPreKey.publicKey)), fromBase64(b.signedPreKey.signature),
      PublicKey.deserialize(fromBase64(b.identityKey)),
      b.kyberPreKey.id, KEMPublicKey.deserialize(fromBase64(b.kyberPreKey.publicKey)), fromBase64(b.kyberPreKey.signature),
    );
    await processPreKeyBundle(bundle, this.#peer(peerId), this.#address, this.#sessions, this.#identities);
  }

  async lock(peerId: string, text: string): Promise<EncryptedMessage> {
    const message = await signalEncrypt(toBytes(text), this.#peer(peerId), this.#address, this.#sessions, this.#identities);
    return {
      kind: message.type() === CiphertextMessageType.PreKey ? 'first' : 'normal',
      body: toBase64(message.serialize()),
    };
  }

  async unlock(peerId: string, message: EncryptedMessage): Promise<string> {
    const body = fromBase64(message.body);
    const peer = this.#peer(peerId);
    const bytes = message.kind === 'first'
      ? await signalDecryptPreKey(PreKeySignalMessage.deserialize(body), peer, this.#address, this.#sessions,
          this.#identities, this.#preKeys, this.#signedPreKeys, this.#kyberPreKeys)
      : await signalDecrypt(SignalMessage.deserialize(body), peer, this.#address, this.#sessions, this.#identities);
    return Buffer.from(bytes).toString('utf8');
  }

  /** Both people see the same code if nobody replaced a key between them. */
  async safetyCode(peerId: string): Promise<string> {
    const peerKey = await this.#identities.getIdentity(this.#peer(peerId));
    if (!peerKey) throw new Error('Send or receive a message first');
    const code = Fingerprint.new(5200, 2, toBytes(this.userId), this.#identity.publicKey, toBytes(peerId), peerKey)
      .displayableFingerprint().toString();
    return code.match(/.{1,5}/g)!.join(' ');
  }

  #peer(id: string) { return ProtocolAddress.new(id, DEVICE_ID); }
}
