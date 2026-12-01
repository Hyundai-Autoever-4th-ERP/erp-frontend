import { Outlet } from 'react-router'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/**
 * 로그인 후 모든 화면을 감싸는 틀 (figma 셸 : 사이드바 232 + 상단바 60)
 * 메뉴 이동해도 틀 유지되고 <Outlet /> 부분만 바뀜
 */

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-page">
      <Sidebar />
      {/* min-w-0 : flex 자식의 기본값을 풀어 넓은 표가 들어와도 본문 밀리지 않고 표 */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex flex-col gap-4 px-7 pt-4.5 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
