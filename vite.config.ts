import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    chunkSizeWarningLimit: 650,
    modulePreload: { polyfill: false },
    assetsInlineLimit: (file) => (/\.(woff2|png)$/.test(file) ? false : undefined),
    rolldownOptions: {
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        v3: fileURLToPath(new URL('./v3/index.html', import.meta.url)),
        v3Hero: fileURLToPath(new URL('./v3/hero/index.html', import.meta.url)),
      },
    },
  },
})
