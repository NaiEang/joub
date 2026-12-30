import type { EncryptedMessage, KeyPackage } from '@joub/shared';
import {
  base64ToBytes, bytesToBase64, createApplicationMessage, createCommit, createGroup, decode,
  defaultCredentialTypes, defaultKeyPackageEqualityConfig, defaultKeyRetentionConfig, defaultLifetimeConfig, defaultPaddingConfig,
  encode, generateKeyPackage, generateKeyPackageWithKey, generateSignatureKeyPair,
  getCiphersuiteImpl, getGroupMembers, joinGroup, makeKeyPackageRef, mlsMessageDecoder, mlsMessageEncoder,
  processKeyPackage, processMessage, protocolVersions, wireformats, zeroOutUint8Array,
  type CiphersuiteImpl, type ClientState, type Credential, type LeafNode, type MlsContext, type MlsMessage,
  type SignatureKeyPair,
} from 'ts-mls';

// MLS (RFC 9420) with the encryption built into the browser: X25519, AES-128-GCM, SHA-256, Ed25519.
const SUITE = 'MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519';

type OwnKeyPackage = Awaited<ReturnType<typeof generateKeyPackage>>;

const text = new TextEncoder();
const basic = (userId: string): Credential => ({ credentialType: defaultCredentialTypes.basic, identity: text.encode(userId) });
const userIdOf = (credential: Credential) => {
  if (credential.credentialType !== defaultCredentialTypes.basic || !('identity' in credential)) throw new Error('Unknown kind of identity');
  return new TextDecoder('utf-8', { fatal: true }).decode(credential.identity as Uint8Array);
};
const open = (body: string): MlsMessage => {
  const message = decode(mlsMessageDecoder, base64ToBytes(body));
  if (!message) throw new Error('This is not a valid message');
  return message;
};

/**
 * One user's browser. Private keys stay inside this object and are lost when the page closes.
 * Week 2: save them in IndexedDB, locked with a WebCrypto key that cannot be exported.
 */
export class Device {
  readonly userId: string;
  #suite: CiphersuiteImpl;
  #signing: SignatureKeyPair;
  #context: MlsContext;
  /** The first key we saw for each person. A different key later is refused. */
  #trusted = new Map<string, string>();
  #unused = new Map<string, OwnKeyPackage>();
  #chats = new Map<string, ClientState>();
  #work: Promise<unknown> = Promise.resolve();

  private constructor(userId: string, suite: CiphersuiteImpl, signing: SignatureKeyPair) {
    this.userId = userId;
    this.#suite = suite;
    this.#signing = signing;
    this.#trusted.set(userId, bytesToBase64(signing.publicKey));
    this.#context = {
      cipherSuite: suite,
      clientConfig: {
        lifetimeConfig: defaultLifetimeConfig,
        keyPackageEqualityConfig: defaultKeyPackageEqualityConfig,
        paddingConfig: defaultPaddingConfig,
        // Keep the keys of up to 100 late messages, and still open a chat after 1000 lost ones.
        keyRetentionConfig: { ...defaultKeyRetentionConfig, retainKeysForGenerations: 100, maximumForwardRatchetSteps: 1000 },
      },
      authService: {
        batchSize: 1,
        validateCredentialBatch: async (batches) => {
          for (const { credential, signaturePublicKey } of batches.flat()) {
            const id = userIdOf(credential);
            const known = this.#trusted.get(id);
            const key = bytesToBase64(signaturePublicKey);
            if (known === undefined) this.#trusted.set(id, key);
            else if (known !== key) return { kind: 'error', error: `The key of ${id} changed` };
          }
          return { kind: 'ok' };
        },
      },
    };
  }

  static async create(userId: string): Promise<Device> {
    const suite = await getCiphersuiteImpl(SUITE);
    return new Device(userId, suite, await generateSignatureKeyPair(suite));
  }

  /** New one-time public keys. Safe to upload. */
  async newKeyPackage(): Promise<KeyPackage> {
    const own = await generateKeyPackageWithKey({ credential: basic(this.userId), signatureKeyPair: this.#signing, cipherSuite: this.#suite });
    this.#unused.set(bytesToBase64(await makeKeyPackageRef(own.publicPackage, this.#suite.hash)), own);
    return bytesToBase64(encode(mlsMessageEncoder, {
      keyPackage: own.publicPackage, wireformat: wireformats.mls_key_package, version: protocolVersions.mls10,
    }));
  }

  /** Opens a private chat. Send the invite to the other person first. */
  startChat(peerId: string, peerKeys: KeyPackage): Promise<EncryptedMessage> {
    return this.#oneAtATime(async () => {
      if (this.#chats.has(peerId)) throw new Error('This chat is already open');
      const message = open(peerKeys);
      if (message.wireformat !== wireformats.mls_key_package) throw new Error('These are not public keys');
      if (userIdOf(message.keyPackage.leafNode.credential) !== peerId) throw new Error('These keys belong to someone else');

      const context = this.#context;
      const own = await generateKeyPackageWithKey({ credential: basic(this.userId), signatureKeyPair: this.#signing, cipherSuite: this.#suite });
      const state = await createGroup({
        context, groupId: text.encode(crypto.randomUUID()), keyPackage: own.publicPackage, privateKeyPackage: own.privatePackage,
      });
      const add = await processKeyPackage({ context, state, keyPackage: message.keyPackage });
      const commit = await createCommit({ context, state, extraProposals: [add], ratchetTreeExtension: true });
      if (!commit.welcome) throw new Error('The chat could not be opened');
      commit.consumed.forEach(zeroOutUint8Array);
      this.#chats.set(peerId, commit.newState);
      return { kind: 'invite', body: bytesToBase64(encode(mlsMessageEncoder, commit.welcome)) };
    });
  }

  async lock(peerId: string, message: string): Promise<EncryptedMessage> {
    return this.#oneAtATime(async () => {
      const result = await createApplicationMessage({ context: this.#context, state: this.#chat(peerId), message: text.encode(message) });
      this.#chats.set(peerId, result.newState);
      result.consumed.forEach(zeroOutUint8Array);
      return { kind: 'message', body: bytesToBase64(encode(mlsMessageEncoder, result.message)) };
    });
  }

  /** Reads a locked message. Returns null for an invite, which has no text. */
  async unlock(peerId: string, incoming: EncryptedMessage): Promise<string | null> {
    return this.#oneAtATime(async () => {
      const message = open(incoming.body);
      if (message.wireformat === wireformats.mls_welcome) {
        await this.#join(peerId, message.welcome);
        return null;
      }
      if (message.wireformat !== wireformats.mls_private_message) throw new Error('This message is not locked');
      const result = await processMessage({
        context: this.#context, state: this.#chat(peerId), message,
        callback: () => 'reject', // nobody may add or remove people in a two-person chat
      });
      if (result.kind !== 'applicationMessage') throw new Error('Changes to a private chat are not allowed');
      this.#chats.set(peerId, result.newState);
      result.consumed.forEach(zeroOutUint8Array);
      return new TextDecoder('utf-8', { fatal: true }).decode(result.message);
    });
  }

  /** Both people see the same code if nobody replaced a key between them. */
  async safetyCode(peerId: string): Promise<string> {
    const peerKey = this.#trusted.get(peerId);
    if (!peerKey || peerId === this.userId) throw new Error('Open a chat first');
    const both = [[this.userId, bytesToBase64(this.#signing.publicKey)], [peerId, peerKey]].sort(([a], [b]) => (a! < b! ? -1 : 1));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-512', text.encode(JSON.stringify(['joub-safety-code-1', ...both]))));
    const group = (i: number) => hash.slice(i * 5, i * 5 + 5).reduce((n, byte) => n * 256 + byte, 0) % 100_000;
    return Array.from({ length: 12 }, (_, i) => String(group(i)).padStart(5, '0')).join(' ');
  }

  async #join(peerId: string, welcome: Parameters<typeof joinGroup>[0]['welcome']) {
    if (this.#chats.has(peerId)) throw new Error('This chat is already open');
    const ref = welcome.secrets.map((s) => bytesToBase64(s.newMember)).find((r) => this.#unused.has(r));
    const own = ref && this.#unused.get(ref);
    if (!own) throw new Error('This invite is not for this device, or it was already used');
    const state = await joinGroup({ context: this.#context, welcome, keyPackage: own.publicPackage, privateKeys: own.privatePackage });
    const people = getGroupMembers(state).map((leaf: LeafNode) => userIdOf(leaf.credential)).sort();
    if (people.length !== 2 || people.join('\n') !== [this.userId, peerId].sort().join('\n')) throw new Error('This invite is from someone else');
    this.#unused.delete(ref);
    this.#chats.set(peerId, state);
  }

  #chat(peerId: string): ClientState {
    const state = this.#chats.get(peerId);
    if (!state) throw new Error('Open a chat first');
    return state;
  }

  /** Two actions at the same moment could reuse a key, so they wait for each other. */
  #oneAtATime<T>(action: () => Promise<T>): Promise<T> {
    const result = this.#work.then(action);
    this.#work = result.catch(() => {});
    return result;
  }
}
