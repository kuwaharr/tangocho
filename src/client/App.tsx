import { useEffect, useState } from 'react'

export function App() {
  const [message, setMessage] = useState('確認中')

  // サーバーと通信できることを確かめる仮の処理。入力画面を作るときに置き換える
  useEffect(() => {
    fetch('/api/health')
      .then((response) => setMessage(response.ok ? '接続できました' : '接続できません'))
      .catch(() => setMessage('接続できません'))
  }, [])

  return (
    <main>
      <h1>tangocho</h1>
      <p>サーバー: {message}</p>
    </main>
  )
}
