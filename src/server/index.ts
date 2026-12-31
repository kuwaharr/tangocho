import { serve } from '@hono/node-server'
import { app } from './app.ts'

serve(
  {
    fetch: app.fetch,
    // 同じ PC からだけ接続できるようにする
    hostname: '127.0.0.1',
    // 変更するときは、vite.config.ts の転送先も合わせる
    port: 8787,
  },
  (info) => {
    console.log(`API サーバー: http://${info.address}:${info.port}`)
  },
)
