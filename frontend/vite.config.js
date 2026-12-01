import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/donors': 'http://localhost:8080',
      '/menus': 'http://localhost:8080',
      '/requests': 'http://localhost:8080',
      '/users': 'http://localhost:8080'
    }
  }
})
