import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // 同じ PC からだけ接続できるようにする
    host: '127.0.0.1',
    // 画面から /api への通信を、Hono のサーバーに転送する
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
})
