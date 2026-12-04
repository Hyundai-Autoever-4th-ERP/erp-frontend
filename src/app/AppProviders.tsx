import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '@/shared/api/client'
import { useSessionStore } from '@/shared/session/sessionStore'

// 캐시 저장소는 앱에 하나만 있어야 하므로 컴포넌트 밖에서 만든다.
// (안에서 만들면 다시 그려질 때마다 캐시가 새로 생겨 사라진다)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx (잘못된 요청, 권한 없음)는 다시 보내도 결과가 같으므로 재시도 x
      // 서버 오류나 연결 실패만 한 번 더 시도
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status && error.status < 500) {
          return false
        }
        return failureCount < 1
      },
      // 창을 다시 볼 때마다 새로 불러오지 않음 (업무 화면에서 표가 갑자기 바뀌지 않게)
      refetchOnWindowFocus: false,
    },
  },
})

// 로그아웃(또는 만료) 시 이전 사용자 데이터가 남지 않도록 캐시 비우기
useSessionStore.subscribe((state, prev) => {
  if (prev.user && !state.user) queryClient.clear()
})

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
