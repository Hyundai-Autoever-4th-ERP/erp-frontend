import { Outlet } from 'react-router'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { RequiredPasswordModal } from '@/features/auth/ui/RequiredPasswordModal'
import { useSessionStore } from '@/shared/session/sessionStore'

/**
 * 로그인 후 모든 화면을 감싸는 틀 (figma 셸 : 사이드바 232 + 상단바 60)
 * 메뉴 이동해도 틀 유지되고 <Outlet /> 부분만 바뀜
 */

export function AppLayout() {
  const user = useSessionStore((state) => state.user)

  return (
    <div className="flex min-h-screen bg-page">
      <Sidebar />
      {/* min-w-0 : flex 자식의 기본값을 풀어 넓은 표가 들어와도 본문 밀리지 않고 표 */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {/* 본문 최대 폭: 1440px 화면의 본문 폭(1208 = 1440 - 사이드바 232)에서 멈추고 가운데 정렬
            (넓은 모니터나 축소한 브라우저에서 표의 한 열이 남는 폭을 다 받아 퍼져 보이던 문제) */}
        <main className="mx-auto flex w-full max-w-[1208px] flex-col gap-4 px-7 pt-4.5 pb-10">
          <Outlet />
        </main>
      </div>
      {/* 비밀번호를 바꿔야 하는 계정은 어느 화면에 있든 변경 모달이 덮음 */}
      {user?.passwordChangeRequired && <RequiredPasswordModal />}
    </div>
  )
}
