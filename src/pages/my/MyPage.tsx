// MY-01 마이페이지

import { ROLE_LABEL } from '@/shared/session/roles'
import {
  useSessionStore,
  type SessionUser,
} from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { Icon } from '@/shared/ui/icon/Icon'
import type { IconName } from '@/shared/ui/icon/icons'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

// 직급, 등록일, 마지막 로그인, 비밀번호 마지막 변경일, 최근 활동은 내 정보 조회 API 생기면 추가 예정
export function MyPage() {
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)

  // RequireAuth 안쪽이라 실제로는 항상 있음
  if (!user) return null

  const signOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <PageHeader
        title="마이페이지"
        description="내 정보를 확인하고 비밀번호를 바꿉니다."
      />

      <SectionCard title="본인 정보" icon="user">
        <div className="flex gap-10 px-8 pt-7 pb-6">
          <div className="flex w-50 shrink-0 flex-col items-center gap-2">
            <span className="mb-1.5 flex size-24 items-center justify-center rounded-pill border border-tintLine bg-tint text-[36px] font-medium text-blueD">
              {user.name.slice(0, 1)}
            </span>
            <span className="text-title-focus text-ink">{user.name}</span>
            <span className="text-caption text-sub tabular-nums">
              {user.employeeNo}
            </span>
            <Badge tone="blue">{ROLE_LABEL[user.role]}</Badge>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <dl className="grid grid-cols-2 gap-x-10">
              <InfoRow label="사번" value={user.employeeNo} />
              <InfoRow label="역할" value={ROLE_LABEL[user.role]} />
              <InfoRow label="소속" value={tenancyLabel(user)} />
              <InfoRow label="이메일" value={user.email ?? '-'} />
            </dl>
            <p className="flex items-center gap-1.5 pt-1 text-caption text-sub">
              <Icon name="info" size={14} className="shrink-0" />
              본인 정보 수정은 시스템 관리자에게 요청하세요.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="보안" icon="lock">
        <div className="divide-y divide-line">
          <SecurityRow
            icon="key"
            title="비밀번호"
            description="현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다."
            action={
              <Button
                variant="primary"
                icon="key"
                onClick={() => navigate('/my/password')}
              >
                비밀번호 변경
              </Button>
            }
          />
          <SecurityRow
            icon="logout"
            title="로그아웃"
            description="이 브라우저에서 로그아웃합니다."
            action={
              <Button icon="logout" onClick={signOut}>
                로그아웃
              </Button>
            }
          />
        </div>
      </SectionCard>
    </>
  )
}

// 본사면 본사, 지점이면 지점 코드 (지점 이름은 창고 API 찾아 바꿀 예정)
function tenancyLabel(user: SessionUser) {
  return user.tenancyType === 'HQ' ? '본사' : `지점 (${user.tenancyCode})`
}

// 회색 머리글 띠가 있는 카드 -> 마이페이지 섹션 카드
function SectionCard({
  title,
  icon,
  children,
}: {
  title: string
  icon: IconName
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-card border border-line bg-card">
      <h2 className="flex items-center gap-2 border-b border-line bg-soft px-5 py-3.5 text-body-strong text-ink">
        <Icon name={icon} size={16} className="text-sub" />
        {title}
      </h2>
      {children}
    </section>
  )
}

// 본인 정보 한 줄: 이름표와 값, 아래 점선
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-dashed border-line py-3.25">
      <dt className="w-24 shrink-0 text-caption text-sub">{label}</dt>
      <dd className="min-w-0 truncate text-body text-text">{value}</dd>
    </div>
  )
}

// 보안 한 줄: 아이콘, 제목과 설명, 오른쪽 버튼
function SecurityRow({
  icon,
  title,
  description,
  action,
}: {
  icon: IconName
  title: string
  description: string
  action: ReactNode
}) {
  return (
    <div className="flex items-center gap-3.5 px-6 py-4.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-fog text-sub">
        <Icon name={icon} size={17} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-strong text-ink">{title}</span>
        <span className="text-caption text-sub">{description}</span>
      </div>
      {action}
    </div>
  )
}
