// US-03 사용자 상세 (ADMIN 전용)

import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useUser } from '@/features/user/api/users'
import { USER_STATUS } from '@/features/user/model/labels'
import { UserEditForm } from '@/features/user/ui/UserEditForm'
import { UserPasswordResetModal } from '@/features/user/ui/UserPasswordResetModal'
import { UserStatusModal } from '@/features/user/ui/UserStatusModal'
import { ApiError } from '@/shared/api/client'
import { toDateTime } from '@/shared/lib/date'
import { ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { useTenancyOptions } from './useTenancyOptions'

export function UserDetailPage() {
  const { id: idParam = '' } = useParams()
  const id = Number(idParam)
  const navigate = useNavigate()
  // 목록에서 넘겨준 검색 조건 (경로 표시로 돌아갈 때 그대로 보이게)
  const listSearch = (useLocation().state as { listSearch?: string } | null)
    ?.listSearch
  const listPath = `/users${listSearch ?? ''}`
  const me = useSessionStore((state) => state.user?.employeeNo)
  const [editing, setEditing] = useState(false)
  const [changingStatus, setChangingStatus] = useState(false)
  const [resetting, setResetting] = useState(false)

  const { data: user, isPending, error, refetch } = useUser(id)
  const { tenancyOptions, tenancyLabel } = useTenancyOptions()
  // 주소의 id가 숫자가 아니면 조회하지 않고 바로 없는 사용자로 안내
  const invalidId = !Number.isInteger(id) || id <= 0

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: '사용자 관리', to: listPath },
        {
          label: user ? `${user.name} (${user.employeeNumber})` : '사용자 상세',
        },
      ]}
    />
  )

  if (isPending && !invalidId) {
    return (
      <>
        {breadcrumb}
        <PageHeader title="사용자 상세" />
        <StateView title="사용자를 불러오는 중입니다." />
      </>
    )
  }

  if (invalidId || error || !user) {
    const notFound =
      invalidId || (error instanceof ApiError && error.status === 404)
    return (
      <>
        {breadcrumb}
        <StateView
          icon={notFound ? 'inbox' : 'alert'}
          tone={notFound ? 'neutral' : 'red'}
          title={
            notFound
              ? '사용자를 찾을 수 없습니다'
              : '사용자를 불러오지 못했습니다'
          }
          description={
            notFound
              ? '삭제되었거나 주소가 잘못되었습니다. 목록에서 다시 선택하세요.'
              : error instanceof ApiError
                ? error.message
                : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate(listPath)}>목록으로</Button>
            </>
          }
        />
      </>
    )
  }

  // 본인은 정지, 초기화할 수 없음 (스스로 잠그는 일 방지)
  const isMe = user.employeeNumber === me
  const suspended = user.userStatus === 'SUSPENDED'
  const status = USER_STATUS[user.userStatus]

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={user.name}
        badges={
          <>
            <Badge tone={status.tone}>{status.label}</Badge>
            {isMe && <Badge tone="blue">본인</Badge>}
          </>
        }
        description={`${user.employeeNumber}, ${tenancyLabel(user)}, ${ROLE_LABEL[user.role]}`}
        actions={
          !editing && (
            <>
              <Button onClick={() => setEditing(true)}>수정</Button>
              <Button
                icon="key"
                disabled={isMe}
                onClick={() => setResetting(true)}
              >
                비밀번호 초기화
              </Button>
              <Button
                variant={suspended ? 'default' : 'danger'}
                icon={suspended ? 'checkCircle' : 'ban'}
                disabled={isMe && !suspended}
                onClick={() => setChangingStatus(true)}
              >
                {suspended ? '정지 해제' : '정지'}
              </Button>
            </>
          )
        }
      />

      {suspended && (
        <Notice tone="danger">
          정지된 계정입니다. 이 사용자는 로그인할 수 없습니다.
        </Notice>
      )}
      {user.userStatus === 'PENDING' && (
        <Notice>
          대기 중인 계정입니다. 임시 비밀번호로 처음 로그인해 비밀번호를 바꾸면
          활성으로 바뀝니다.
        </Notice>
      )}
      {isMe && !editing && (
        <Notice>
          본인 계정은 정지하거나 비밀번호를 초기화할 수 없습니다. 비밀번호는
          마이페이지에서 바꿉니다.
        </Notice>
      )}

      <div className="grid grid-cols-2 items-start gap-4">
        <Card title={editing ? '기본 정보 수정' : '기본 정보'}>
          {editing ? (
            <UserEditForm
              user={user}
              tenancyOptions={tenancyOptions}
              tenancyLabel={tenancyLabel(user)}
              isMe={isMe}
              onDone={() => setEditing(false)}
            />
          ) : (
            <KeyValue
              labelWidth={104}
              items={[
                { label: '사번', value: user.employeeNumber },
                { label: '이름', value: user.name },
                { label: '직급', value: user.position || '-' },
                { label: '소속', value: tenancyLabel(user) },
                { label: '역할', value: ROLE_LABEL[user.role] },
              ]}
            />
          )}
        </Card>
        <Card title="계정 정보">
          <KeyValue
            labelWidth={120}
            items={[
              {
                label: '상태',
                value: <Badge tone={status.tone}>{status.label}</Badge>,
              },
              { label: '이메일', value: user.email ?? '-' },
              { label: '등록일', value: toDateTime(user.createdAt) },
              {
                label: '마지막 로그인',
                value: user.lastLoginAt
                  ? toDateTime(user.lastLoginAt)
                  : '로그인 기록 없음',
              },
              {
                label: '비밀번호 변경일',
                value: user.passwordChangedAt
                  ? toDateTime(user.passwordChangedAt)
                  : '변경 기록 없음',
              },
            ]}
          />
        </Card>
      </div>

      {changingStatus && (
        <UserStatusModal
          user={user}
          tenancyLabel={tenancyLabel(user)}
          onClose={() => setChangingStatus(false)}
        />
      )}
      {resetting && (
        <UserPasswordResetModal
          user={user}
          tenancyLabel={tenancyLabel(user)}
          onClose={() => setResetting(false)}
        />
      )}
    </>
  )
}
