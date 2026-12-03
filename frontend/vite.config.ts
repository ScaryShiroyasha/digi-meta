/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // "@/..." apunta a src/. Así los imports no dependen de cuántas
    // carpetas hay que subir ("../../../").
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // TODO(Fase 4): aquí va el proxy de /api hacia Django (ver docs/frontend-rediseno.md).
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
