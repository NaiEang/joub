import { contextBridge, ipcRenderer } from 'electron';
import type { JoubBridge } from '../bridge.ts';

const bridge: JoubBridge = {
  checkApi: () => ipcRenderer.invoke('api:check'),
  testEncryption: (text) => ipcRenderer.invoke('encryption:test', text),
};

contextBridge.exposeInMainWorld('joub', bridge);
