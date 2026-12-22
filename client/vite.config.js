import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          'query-state': ['@tanstack/react-query', 'zustand', 'socket.io-client'],
          'i18n-icons': ['i18next', 'react-i18next', 'i18next-browser-languagedetector', 'react-icons'],
        },
      },
    },
  },
})
