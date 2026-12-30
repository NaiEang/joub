import { Device } from '@joub/crypto';
import type { HealthReport } from '@joub/shared';
import { BrowserWindow, app, ipcMain, session, type IpcMainInvokeEvent } from 'electron';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EncryptionTest } from '../bridge.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const API = process.env.JOUB_API_URL ?? 'http://localhost:8787';
const devPage = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;

let window: BrowserWindow | null = null;

/** Only our own window may ask the main process to do things. */
const fromOurWindow = (event: IpcMainInvokeEvent) => {
  if (!window || event.senderFrame !== window.webContents.mainFrame) throw new Error('Not allowed');
};

ipcMain.handle('api:check', async (event): Promise<HealthReport | null> => {
  fromOurWindow(event);
  try {
    const res = await fetch(`${API}/health`, { signal: AbortSignal.timeout(5000) });
    return (await res.json()) as HealthReport;
  } catch {
    return null; // the API is not running
  }
});

// Planning week test: two users on this laptop exchange one locked message.
ipcMain.handle('encryption:test', async (event, text: unknown): Promise<EncryptionTest> => {
  fromOurWindow(event);
  if (typeof text !== 'string' || !text.trim() || text.length > 500) throw new Error('Write 1 to 500 characters');
  const [dara, sreyleak] = await Promise.all([Device.create('dara'), Device.create('sreyleak')]);
  await dara.startChat('sreyleak', sreyleak.publicBundle());
  const locked = await dara.lock('sreyleak', text);
  const received = await sreyleak.unlock('dara', locked);
  return { sent: text, serverSees: locked.body, received, safetyCode: await dara.safetyCode('sreyleak') };
});

function openWindow() {
  window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    title: 'Joub',
    backgroundColor: '#f4f8f6',
    webPreferences: {
      preload: join(here, '../preload/index.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.on('closed', () => { window = null; });
  if (devPage) void window.loadURL(devPage);
  else void window.loadFile(join(here, '../renderer/index.html'));
}

// Stay inside the app: no pop-ups and no moving to other pages.
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event) => event.preventDefault());
});

void app.whenReady().then(() => {
  // Week 3 allows the camera and microphone here, for calls only.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, answer) => answer(false));
  openWindow();
  app.on('activate', () => { if (!window) openWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
