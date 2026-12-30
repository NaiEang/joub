// Shapes used by both the website and the API.
// Nothing here may ever contain a private key or readable private text.

/** One-time public keys. A device uploads many; each one starts one private chat. Base64. */
export type KeyPackage = string;

/** A locked message. This is all the server ever sees. */
export interface EncryptedMessage {
  /** "invite" opens a private chat, "message" is a normal message inside it. */
  kind: 'invite' | 'message';
  /** Base64 ciphertext. */
  body: string;
}

export interface HealthReport {
  ok: boolean;
  checks: { database: boolean; files: boolean; liveChat: boolean };
}
