// Shapes used by both the desktop app and the API.
// Nothing here may ever contain a private key or readable private text.

/** Public keys a device uploads so others can start a private chat. Base64 strings. */
export interface KeyBundle {
  registrationId: number;
  deviceId: number;
  identityKey: string;
  signedPreKey: { id: number; publicKey: string; signature: string };
  kyberPreKey: { id: number; publicKey: string; signature: string };
  oneTimePreKey: { id: number; publicKey: string } | null;
}

/** A locked message. This is all the server ever sees. */
export interface EncryptedMessage {
  /** "first" starts a session, "normal" continues one. */
  kind: 'first' | 'normal';
  /** Base64 ciphertext. */
  body: string;
}

export interface HealthReport {
  ok: boolean;
  checks: { database: boolean; files: boolean; liveChat: boolean };
}
