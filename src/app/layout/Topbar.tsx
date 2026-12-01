import { useNavigate } from 'react-router'
import { ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Icon } from '@/shared/ui/icon/Icon'

// 프로필 드롭다운(마이페이지, 비밀번호 변경, 로그아웃)은 공통 컴포넌트 작업 이후 진행 예정
export function Topbar() {
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)
  const navigate = useNavigate()

  if (!user) return null

  return (
    <header className="flex h-topbar shrink-0 items-center justify-end border-b border-line px-7">
      <div className="flex items-center gap-2 py-1 pr-2.5 pl-1">
        <span className="flex size-7.5 items-center justify-center rounded-pill bg-tint text-label text-blueD">
          {user.name.slice(0, 1)}
        </span>
        <div className="flex flex-col">
          <span className="text-body-strong text-ink">
            {user.name} ({user.employeeNo})
          </span>
          <span className="text-caption text-sub">
            {ROLE_LABEL[user.role]}
            {user.branchName ? `, ${user.branchName}` : ''}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          logout()
          navigate('/login', { replace: true })
        }}
        className="flex items-center gap-1.5 rounded-ctl px-2.5 py-2 text-body text-sub hover:bg-fog"
      >
        <Icon name="logout" size={16} />
      </button>
    </header>
  )
}
