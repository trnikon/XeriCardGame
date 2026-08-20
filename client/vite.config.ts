import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  // Defaults to '/' for dev and standalone/Docker. Set VITE_BASE=/xeri/ when
  // building for a subpath deployment behind nginx.
  base: process.env.VITE_BASE || '/',
  server: {
    port: 5173,
  },
});
