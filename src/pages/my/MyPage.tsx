// MY-01 마이페이지

import { useMe } from '@/features/auth/api/me'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { toDateTime } from '@/shared/lib/date'
import { ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { Icon } from '@/shared/ui/icon/Icon'
import type { IconName } from '@/shared/ui/icon/icons'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useSignOut } from '@/features/auth/api/logout'
import { EmailChangeModal } from '@/features/auth/ui/EmailChangeModal'

// 직급, 등록일, 마지막 로그인, 비밀번호 변경일, 이메일은 내 정보 API로 채움 (최근 활동은 API 생기면 추가)
// 이메일만 본인이 직접 바꾸고, 나머지는 관리자가 바꿈
export function MyPage() {
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const signOut = useSignOut()
  const me = useMe()
  const [emailOpen, setEmailOpen] = useState(false)
  // 지점 소속은 지점 코드(= 창고 코드)라서 창고 이름으로 보여 줌
  const { data: warehouses = [] } = useWarehouses()

  // RequireAuth 안쪽이라 실제로는 항상 있음
  if (!user) return null

  const profile = me.data
  // 불러오는 중이거나 실패하면 "-"
  const position = profile?.position || '-'
  const createdAt = profile ? profile.createdAt.slice(0, 10) : '-'
  const lastLoginAt = profile?.lastLoginAt
    ? toDateTime(profile.lastLoginAt)
    : '-'
  const email = profile ? (profile.email ?? '-') : (user.email ?? '-')
  const passwordDescription = profile
    ? profile.passwordChangedAt
      ? `마지막 변경 ${profile.passwordChangedAt.slice(0, 10)}`
      : '변경 기록 없음'
    : '현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다.'
  const tenancy =
    user.tenancyType === 'HQ'
      ? '본사'
      : (warehouses.find((warehouse) => warehouse.code === user.tenancyCode)
          ?.name ?? user.tenancyCode)

  return (
    <>
      <PageHeader
        title="마이페이지"
        description="내 정보를 확인하고 이메일과 비밀번호를 바꿉니다."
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
            {/* 두 열: 왼쪽 사번, 역할, 소속 / 오른쪽 직급, 등록일, 마지막 로그인, 이메일은 맨 아래 한 줄 전체 */}
            <dl className="grid grid-cols-2 gap-x-10">
              <InfoRow label="사번" value={user.employeeNo} />
              <InfoRow label="직급" value={position} />
              <InfoRow label="역할" value={ROLE_LABEL[user.role]} />
              <InfoRow label="등록일" value={createdAt} />
              <InfoRow label="소속" value={tenancy} />
              <InfoRow label="마지막 로그인" value={lastLoginAt} />
              <InfoRow
                label="이메일"
                value={email}
                wide
                action={
                  // 지금 값을 알아야 채워서 열 수 있어서 내 정보를 불러온 뒤에만 보임
                  profile && (
                    <button
                      type="button"
                      aria-label={profile.email ? '이메일 변경' : '이메일 등록'}
                      title={profile.email ? '이메일 변경' : '이메일 등록'}
                      onClick={() => setEmailOpen(true)}
                      className="-my-1 flex size-7 shrink-0 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-blueD"
                    >
                      <Icon name="pencil" size={15} />
                    </button>
                  )
                }
              />
            </dl>
            {me.isError && (
              <p className="flex items-center gap-2 text-caption text-red-fg">
                <Icon name="alert" size={14} className="shrink-0" />
                추가 정보를 불러오지 못했습니다.
                <Button size="sm" variant="link" onClick={() => me.refetch()}>
                  다시 시도
                </Button>
              </p>
            )}
            <p className="flex items-center gap-1.5 pt-1 text-caption text-sub">
              <Icon name="info" size={14} className="shrink-0" />
              이메일 외의 본인 정보 수정은 시스템 관리자에게 요청하세요.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="보안" icon="lock">
        <div className="divide-y divide-line">
          <SecurityRow
            icon="key"
            title="비밀번호"
            description={passwordDescription}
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

      {emailOpen && profile && (
        <EmailChangeModal
          email={profile.email}
          onClose={() => setEmailOpen(false)}
        />
      )}
    </>
  )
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

// 본인 정보 한 줄: 이름표와 값, 아래 점선 (action은 값 바로 뒤 버튼)
// - wide: 두 열을 다 쓰고 긴 값은 자르지 않고 줄바꿈 (이메일은 40자까지라 반 칸에서 잘림)
function InfoRow({
  label,
  value,
  action,
  wide = false,
}: {
  label: string
  value: string
  action?: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className={`flex items-center gap-3 border-b border-dashed border-line py-3.25 ${wide ? 'col-span-2' : ''}`}
    >
      <dt className="w-24 shrink-0 text-caption text-sub">{label}</dt>
      <dd
        className={`min-w-0 text-body text-text ${wide ? 'break-all' : 'truncate'}`}
      >
        {value}
      </dd>
      {action}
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
