import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    outDir: 'dist-blogger',
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      external: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
      output: {
        format: 'es',
        codeSplitting: false,
        entryFileNames: 'blogger-app.js',
        assetFileNames: 'blogger-style.[ext]',
        paths: {
          'firebase/app': 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js',
          'firebase/auth': 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js',
          'firebase/firestore': 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js',
        },
      },
    },
  },
});
