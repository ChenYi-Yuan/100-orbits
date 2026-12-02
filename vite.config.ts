import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  ...(mode === 'offline' ? {
    build: {
      outDir: 'dist-offline', copyPublicDir: false, cssCodeSplit: false,
      assetsInlineLimit: () => true, modulePreload: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  } : {}),
}));
