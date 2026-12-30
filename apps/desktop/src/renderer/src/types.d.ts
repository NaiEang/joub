/// <reference types="vite/client" />
import type { JoubBridge } from '../../bridge.ts';

declare global {
  interface Window { joub: JoubBridge }
}
