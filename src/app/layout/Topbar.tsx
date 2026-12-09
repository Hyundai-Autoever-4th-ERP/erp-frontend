import { useNavigate } from 'react-router'
import { ROLE_LABEL } from '@/shared/session/roles'
import {
  useSessionStore,
  type SessionUser,
} from '@/shared/session/sessionStore'
import { DropdownMenu } from '@/shared/ui/dropdown-menu/DropdownMenu'
import { Icon } from '@/shared/ui/icon/Icon'

// 상단바: 오른쪽 프로필 버튼을 누르면 마이페이지, 비밀번호 변경, 로그아웃 메뉴가 열린다
export function Topbar() {
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)
  const navigate = useNavigate()

  if (!user) return null

  return (
    <header className="flex h-topbar shrink-0 items-center justify-end border-b border-line px-7">
      <DropdownMenu
        align="end"
        width={260}
        header={
          <div className="flex items-center gap-2.5 p-2.5">
            <UserAvatar user={user} size="lg" />
            <UserText user={user} />
          </div>
        }
        items={[
          {
            key: 'my',
            label: '마이페이지',
            icon: 'user',
            onSelect: () => navigate('/my'),
          },
          {
            key: 'password',
            label: '비밀번호 변경',
            icon: 'key',
            onSelect: () => navigate('/password'),
          },
          'divider',
          {
            key: 'logout',
            label: '로그아웃',
            icon: 'logout',
            tone: 'danger',
            onSelect: () => {
              logout()
              navigate('/login', { replace: true })
            },
          },
        ]}
        trigger={(props) => (
          <button
            type="button"
            {...props}
            className="flex items-center gap-2 rounded-ctl py-1 pr-2 pl-1 text-left hover:bg-fog"
          >
            <UserAvatar user={user} size="md" />
            <UserText user={user} />
            <Icon name="chevDown" size={14} className="text-sub" />
          </button>
        )}
      />
    </header>
  )
}

const AVATAR_SIZE = { md: 'size-7.5', lg: 'size-8.5' } as const

// 이름 첫 글자 동그라미
function UserAvatar({
  user,
  size,
}: {
  user: SessionUser
  size: keyof typeof AVATAR_SIZE
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-pill bg-tint text-label text-blueD ${AVATAR_SIZE[size]}`}
    >
      {user.name.slice(0, 1)}
    </span>
  )
}

// 이름(사번)과 역할, 지점
function UserText({ user }: { user: SessionUser }) {
  return (
    <span className="flex flex-col">
      <span className="text-body-strong text-ink">
        {user.name} ({user.employeeNo})
      </span>
      <span className="text-caption text-sub">
        {ROLE_LABEL[user.role]}
        {/* 지점 이름은 창고 API 준비 후 지점 코드로 조회해 바꿀 예정 */}
        {user.tenancyType === 'BRANCH' ? `, ${user.tenancyCode}` : ''}
      </span>
    </span>
  )
}
