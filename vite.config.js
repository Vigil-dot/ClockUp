import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// Numéro de version (package.json), affichable dans l'appli.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version.replace(/\.0$/, '')) }, // 1.0.0 → « 1.0 »
  server: { host: '0.0.0.0', port: 5176, strictPort: true },
});
