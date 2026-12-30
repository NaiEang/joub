import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { assetsInlineLimit: 0 }, // our security rules block fonts written inside the CSS
  server: { proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
});
