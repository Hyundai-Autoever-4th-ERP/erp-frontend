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
      // 화면에서 보낸 /api 요청을 개발 서버가 Gateway로 대신 전달함
      // 브라우저 입장에서는 같은 주소 (5173)으로 보내는 것 -> CORS에 걸리지 않음
      // 모든 서비스가 Gateway로 모임, /api 한 줄이면 됨
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:8080',
          changeOrigin: true,
          // 서버 인증서가 정식이 아니어도 전달 (IP 주소 https 서버용)
          secure: false,
        },
      },
    },
  }
})
