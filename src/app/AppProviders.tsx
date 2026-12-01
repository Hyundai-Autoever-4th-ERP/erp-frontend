import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

// 캐시 저장소는 앱에 하나만 있어야 하므로 컴포넌트 밖에서 만든다.
// (안에서 만들면 다시 그려질 때마다 캐시가 새로 생겨 사라진다)
const queryClient = new QueryClient()

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
