import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  // LAN preview: bind to 0.0.0.0, allow any host so phones on the same WiFi
  // (and any tunnel service) can reach the dev server without being rejected
  // by Vite's host-check middleware.
  server: { host: true, allowedHosts: true },
  build: {
    sourcemap: false, // The 3D hero (three.js) is one lazy chunk of ~620 kB, loaded after the page is interactive.
    chunkSizeWarningLimit: 700,
    rollupOptions: { output: { manualChunks: { 'react-vendor': ['react','react-dom','react-router-dom'], 'supabase': ['@supabase/supabase-js'] } } },
  },
});
