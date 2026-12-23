// US-01 사용자 목록 (ADMIN 전용)

import { useState, type SyntheticEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useUsers } from '@/features/user/api/users'
import { USER_STATUS } from '@/features/user/model/labels'
import type { User } from '@/features/user/model/types'
import { UserCreateModal } from '@/features/user/ui/UserCreateModal'
import { UserPasswordResetModal } from '@/features/user/ui/UserPasswordResetModal'
import { UserStatusModal } from '@/features/user/ui/UserStatusModal'
import { ApiError } from '@/shared/api/client'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { ROLE_LABEL, ROLES, type Role } from '@/shared/session/roles'
import {
  useSessionStore,
  type TenancyType,
} from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { DropdownMenu } from '@/shared/ui/dropdown-menu/DropdownMenu'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { Icon } from '@/shared/ui/icon/Icon'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import {
  Table,
  type TableColumn,
  type TableSort,
} from '@/shared/ui/table/Table'
import { useTenancyOptions } from './useTenancyOptions'

const STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const
const TENANCY_TYPES = ['HQ', 'BRANCH'] as const
const TENANCY_LABEL: Record<TenancyType, string> = {
  HQ: '본사',
  BRANCH: '지점',
}

// 정렬할 수 있는 열 (서버 정렬 필드 이름과 같음)
const SORT_KEYS = [
  'employeeNumber',
  'name',
  'tenancyCode',
  'role',
  'userStatus',
  'createdAt',
] as const
// 쪽 크기 (워크북 US-01: 10, 20, 50, 기본 20)
const PAGE_SIZES = [10, 20, 50]

// 관리 역할은 파랑, 나머지는 회색 배지
const ROLE_TONE: Record<Role, 'blue' | 'gray'> = {
  ADMIN: 'blue',
  HQ_MANAGER: 'blue',
  BRANCH_MANAGER: 'blue',
  HQ_STAFF: 'gray',
  BRANCH_STAFF: 'gray',
}

// 행 메뉴를 눌러도 행 클릭(상세 이동)이 같이 일어나지 않게
const stop = (event: SyntheticEvent) => event.stopPropagation()

/** 주소의 정렬 값 (예: name,asc) -> 표 정렬 상태, 잘못된 값이면 없음 */
function toSort(value: string | undefined): TableSort | undefined {
  const [key, direction] = value?.split(',') ?? []
  const sortKey = oneOf(key, SORT_KEYS)
  const sortDirection = oneOf(direction, ['asc', 'desc'] as const)
  return sortKey && sortDirection
    ? { key: sortKey, direction: sortDirection }
    : undefined
}

export function UserListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const me = useSessionStore((state) => state.user?.employeeNo)
  // 정지 또는 해제, 비밀번호 초기화할 사용자 (없으면 모달 닫힘)
  const [statusTarget, setStatusTarget] = useState<User>()
  const [resetTarget, setResetTarget] = useState<User>()
  const [creating, setCreating] = useState(false)
  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침해도 유지)
  const params = useListParams({ pageSizes: PAGE_SIZES })
  const role = oneOf(params.get('role'), ROLES)
  const tenancyType = oneOf(params.get('tenancy'), TENANCY_TYPES)
  const status = oneOf(params.get('status'), STATUSES)
  const sort = toSort(params.get('sort'))

  const { data, isPending, isError, error, refetch, isFetching } = useUsers({
    search: params.query,
    role,
    tenancyType,
    userStatus: status,
    sort: sort ? `${sort.key},${sort.direction}` : undefined,
    // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
    page: params.page - 1,
    size: params.pageSize,
  })
  // 소속 이름과 사용자 추가의 소속 선택지 (본사 + 활성 지점)
  const { tenancyOptions, tenancyLabel } = useTenancyOptions()

  // 상세로 이동 (경로 표시로 돌아올 때 검색 조건이 그대로 보이게 넘김)
  const openDetail = (user: User) =>
    navigate(`/users/${user.id}`, {
      state: { listSearch: location.search },
    })

  const columns: TableColumn<User>[] = [
    {
      key: 'employeeNumber',
      header: '사번',
      width: 110,
      sortable: true,
      render: (user) => (
        <span className="flex items-center gap-1.5">
          {user.employeeNumber}
          {user.employeeNumber === me && <Badge tone="blue">본인</Badge>}
        </span>
      ),
    },
    {
      key: 'name',
      header: '이름',
      width: 120,
      sortable: true,
      render: (user) => <span className="truncate">{user.name}</span>,
    },
    {
      key: 'tenancyCode',
      header: '소속',
      width: 140,
      sortable: true,
      render: tenancyLabel,
    },
    {
      key: 'role',
      header: '역할',
      width: 120,
      sortable: true,
      render: (user) => (
        <Badge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role]}</Badge>
      ),
    },
    {
      key: 'userStatus',
      header: '상태',
      width: 80,
      sortable: true,
      render: (user) => (
        <Badge tone={USER_STATUS[user.userStatus].tone}>
          {USER_STATUS[user.userStatus].label}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: '가입일',
      width: 104,
      sortable: true,
      render: (user) => user.createdAt.slice(0, 10),
    },
    {
      key: 'actions',
      header: '',
      width: 56,
      render: (user) => {
        // 본인은 정지, 초기화할 수 없음 (스스로 잠그는 일 방지)
        const isMe = user.employeeNumber === me
        return (
          <div onClick={stop} onKeyDown={stop}>
            <DropdownMenu
              align="end"
              width={180}
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  aria-label={`${user.name} 관리`}
                  className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
                >
                  <Icon name="more" size={16} />
                </button>
              )}
              items={[
                {
                  key: 'detail',
                  label: '상세',
                  icon: 'eye',
                  onSelect: () => openDetail(user),
                },
                {
                  key: 'reset',
                  label: '비밀번호 초기화',
                  icon: 'key',
                  disabled: isMe,
                  description: isMe
                    ? '본인 비밀번호는 마이페이지에서 바꿉니다.'
                    : undefined,
                  onSelect: () => setResetTarget(user),
                },
                // 정지는 위험 항목이라 구분선 아래 마지막에 둠
                'divider',
                user.userStatus === 'SUSPENDED'
                  ? {
                      key: 'activate',
                      label: '정지 해제',
                      icon: 'checkCircle',
                      onSelect: () => setStatusTarget(user),
                    }
                  : {
                      key: 'suspend',
                      label: '정지',
                      icon: 'ban',
                      tone: 'danger',
                      disabled: isMe,
                      description: isMe
                        ? '본인 계정은 정지할 수 없습니다.'
                        : undefined,
                      onSelect: () => setStatusTarget(user),
                    },
              ]}
            />
          </div>
        )
      },
    },
  ]
  const changeSort = (next: TableSort) =>
    params.update({ sort: `${next.key},${next.direction}` })

  return (
    <>
      <PageHeader
        title="사용자 관리"
        description="전사 모든 소속의 사용자를 조회하고 정지, 비밀번호 초기화를 처리합니다."
        actions={
          <>
            <Button
              icon="refresh"
              busy={isFetching && !isPending}
              onClick={() => refetch()}
            >
              새로고침
            </Button>
            <Button
              variant="primary"
              icon="plus"
              onClick={() => setCreating(true)}
            >
              사용자 추가
            </Button>
          </>
        }
      />

      <FilterBar
        search={{
          value: params.keyword,
          onChange: (value) => params.setKeyword(value.slice(0, 50)),
          placeholder: '이름 또는 사번 검색',
        }}
        filters={[
          {
            key: 'role',
            label: '역할',
            value: role && ROLE_LABEL[role],
            options: ROLES.map((value) => ({
              value,
              label: ROLE_LABEL[value],
            })),
            onSelect: (value) => params.update({ role: value }),
            onClear: () => params.update({ role: undefined }),
          },
          {
            key: 'tenancy',
            label: '소속',
            value: tenancyType && TENANCY_LABEL[tenancyType],
            options: TENANCY_TYPES.map((value) => ({
              value,
              label: TENANCY_LABEL[value],
            })),
            onSelect: (value) => params.update({ tenancy: value }),
            onClear: () => params.update({ tenancy: undefined }),
          },
          {
            key: 'status',
            label: '상태',
            value: status && USER_STATUS[status].label,
            options: STATUSES.map((value) => ({
              value,
              label: USER_STATUS[value].label,
            })),
            onSelect: (value) => params.update({ status: value }),
            onClear: () => params.update({ status: undefined }),
          },
        ]}
        onResetAll={() => params.reset(['role', 'tenancy', 'status'])}
      />

      {isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="사용자 목록을 불러오지 못했습니다"
          description={
            // 서버가 보낸 문구가 있으면 그대로 (예: 비밀번호를 먼저 변경해야 합니다.)
            error instanceof ApiError
              ? error.message
              : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          // 문의할 때 그대로 전달할 수 있게 오류 코드와 상태 코드 표시
          code={
            error instanceof ApiError
              ? `오류 코드 ${error.code}${error.status ? ` (HTTP ${error.status})` : ''}`
              : undefined
          }
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.content ?? []}
            rowKey={(user) => user.id}
            sort={sort}
            onSortChange={changeSort}
            onRowClick={openDetail}
            rowTone={(user) =>
              user.userStatus === 'SUSPENDED' ? 'dim' : undefined
            }
            loading={isPending}
            empty={
              <StateView
                icon="search"
                title="검색 결과가 없습니다"
                actions={
                  <Button
                    onClick={() => params.reset(['role', 'tenancy', 'status'])}
                  >
                    필터 초기화
                  </Button>
                }
              />
            }
          />
          <Pagination
            page={params.page}
            pageSize={params.pageSize}
            pageSizeOptions={params.pageSizes}
            total={data?.totalElements ?? 0}
            loading={isPending}
            onPageChange={params.setPage}
            onPageSizeChange={params.setPageSize}
          />
        </>
      )}

      {creating && (
        <UserCreateModal
          tenancyOptions={tenancyOptions}
          onClose={() => setCreating(false)}
        />
      )}
      {statusTarget && (
        <UserStatusModal
          user={statusTarget}
          tenancyLabel={tenancyLabel(statusTarget)}
          onClose={() => setStatusTarget(undefined)}
        />
      )}
      {resetTarget && (
        <UserPasswordResetModal
          user={resetTarget}
          tenancyLabel={tenancyLabel(resetTarget)}
          onClose={() => setResetTarget(undefined)}
        />
      )}
    </>
  )
}
