import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Em desenvolvimento, tudo que o frontend pedir em /api/... o Vite repassa
    // para o FastAPI (uvicorn em 127.0.0.1:8000), tirando o "/api" do caminho.
    // Ex.: /api/clientes  ->  http://127.0.0.1:8000/clientes
    // Para o navegador é tudo a mesma origem (5173), então não precisa de CORS.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
