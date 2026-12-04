import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 설정 파일에서는 import.meta.env를 쓸 수 없어서 .env를 직접 읽는다
  const env = loadEnv(mode, process.cwd())

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      // 화면에서 보낸 /api/auth 요청을 개발 서버가 Auth 서버로 대신 전달함
      // 브라우저 입장에서는 같은 주소 (5173)으로 보내는 것이라 CORS에 걸리지 않음
      // 다른 서비스는 연동하는 이슈에서 한 줄씩 추가한다
      proxy: {
        '/api/auth' : {
          target: env.VITE_AUTH_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
