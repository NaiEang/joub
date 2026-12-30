import {
  Direction, IdentityChange, IdentityKeyStore, KyberPreKeyRecord, KyberPreKeyStore,
  PreKeyRecord, PreKeyStore, PrivateKey, ProtocolAddress, PublicKey, SessionRecord,
  SessionStore, SignedPreKeyRecord, SignedPreKeyStore,
} from '@signalapp/libsignal-client';

// In-memory storage: everything is lost when the app closes.
// Week 2 replaces these classes with an encrypted local database.
// Keep the class shapes the same and device.ts will not need to change.

const need = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`${what} not found`);
  return value;
};

export class MemorySessions extends SessionStore {
  #data = new Map<string, Uint8Array>();
  async saveSession(name: ProtocolAddress, record: SessionRecord) {
    this.#data.set(name.toString(), record.serialize());
  }
  async getSession(name: ProtocolAddress) {
    const saved = this.#data.get(name.toString());
    return saved ? SessionRecord.deserialize(new Uint8Array(saved)) : null;
  }
  async getExistingSessions(names: ProtocolAddress[]) {
    return Promise.all(names.map(async (n) => need((await this.getSession(n)) ?? undefined, 'Session')));
  }
}

export class MemoryIdentities extends IdentityKeyStore {
  #known = new Map<string, PublicKey>();
  #key: PrivateKey;
  #registrationId: number;
  constructor(key: PrivateKey, registrationId: number) {
    super();
    this.#key = key;
    this.#registrationId = registrationId;
  }
  async getIdentityKey() { return this.#key; }
  async getLocalRegistrationId() { return this.#registrationId; }
  async saveIdentity(name: ProtocolAddress, key: PublicKey) {
    const before = this.#known.get(name.toString());
    this.#known.set(name.toString(), key);
    return before && !before.equals(key) ? IdentityChange.ReplacedExisting : IdentityChange.NewOrUnchanged;
  }
  /** Trust a key the first time we see it. Refuse it if it later changes. */
  async isTrustedIdentity(name: ProtocolAddress, key: PublicKey, _direction: Direction) {
    const known = this.#known.get(name.toString());
    return known === undefined || known.equals(key);
  }
  async getIdentity(name: ProtocolAddress) { return this.#known.get(name.toString()) ?? null; }
}

export class MemoryPreKeys extends PreKeyStore {
  #data = new Map<number, PreKeyRecord>();
  async savePreKey(id: number, record: PreKeyRecord) { this.#data.set(id, record); }
  async getPreKey(id: number) { return need(this.#data.get(id), 'One-time key'); }
  async removePreKey(id: number) { this.#data.delete(id); }
}

export class MemorySignedPreKeys extends SignedPreKeyStore {
  #data = new Map<number, SignedPreKeyRecord>();
  async saveSignedPreKey(id: number, record: SignedPreKeyRecord) { this.#data.set(id, record); }
  async getSignedPreKey(id: number) { return need(this.#data.get(id), 'Signed key'); }
}

export class MemoryKyberPreKeys extends KyberPreKeyStore {
  #data = new Map<number, KyberPreKeyRecord>();
  #used = new Set<string>();
  async saveKyberPreKey(id: number, record: KyberPreKeyRecord) { this.#data.set(id, record); }
  async getKyberPreKey(id: number) { return need(this.#data.get(id), 'Kyber key'); }
  /** The same first message must never be accepted twice. */
  async markKyberPreKeyUsed(id: number, signedId: number, baseKey: PublicKey) {
    const use = `${id}:${signedId}:${Buffer.from(baseKey.serialize()).toString('base64')}`;
    if (this.#used.has(use)) throw new Error('This first message was already used');
    this.#used.add(use);
  }
}
