import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/jost'
import './index.css'
import App from './App.tsx'

// O roteador agora fica dentro do App (RouterProvider), por isso não há mais <BrowserRouter> aqui.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
