import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        // Main entry (standalone dev / portal)
        main: path.resolve(__dirname, 'index.html'),
        // Admin builder (Zendesk nav_bar iframe)
        admin: path.resolve(__dirname, 'admin.html'),
        // Agent sidebar (Zendesk ticket_sidebar iframe)
        sidebar: path.resolve(__dirname, 'sidebar.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
