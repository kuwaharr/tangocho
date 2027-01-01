import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './style.css'

const root = document.getElementById('root')
if (!root) {
  throw new Error('index.html に id が root の要素がありません')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
