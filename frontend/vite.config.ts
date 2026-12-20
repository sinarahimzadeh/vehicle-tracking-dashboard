import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  build: {
    rollupOptions: {
      output: {
        // Keep the map engine cached when the dashboard or its styles change.
        manualChunks: { maplibre: ['maplibre-gl'], charts: ['recharts'] },
      },
    },
  },
});
