import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#142033',
            color: '#e6edf6',
            border: '1px solid #2b3a50',
            fontSize: '12px',
          },
        }}
      />
    </BrowserRouter>
  </StrictMode>,
)
