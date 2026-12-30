import type { HealthReport } from '@joub/shared';

export interface EncryptionTest {
  sent: string;
  serverSees: string;
  received: string;
  safetyCode: string;
}

/** Everything the screens may ask the main process to do. Keep this list short. */
export interface JoubBridge {
  checkApi(): Promise<HealthReport | null>;
  testEncryption(text: string): Promise<EncryptionTest>;
}
