// SO-01 본사 목록, SO-04 지점 목록 공용 (같은 목록 API를 역할에 따라 다르게 보여 줌)

import { useEffect, type SyntheticEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import {
  salesOrderKeys,
  useSalesOrders,
  useSalesOrderSummary,
} from '@/features/sales/api/salesOrders'
import { SO_STATUS } from '@/features/sales/model/labels'
import {
  canHqCancelSalesOrders,
  canReviewSalesOrders,
  canShipSalesOrders,
} from '@/features/sales/model/permissions'
import type {
  SalesOrderSort,
  SalesOrderStatus,
  SalesOrderSummary,
} from '@/features/sales/model/types'
import { formatNumber } from '@/shared/lib/format'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { usePeriodParams } from '@/shared/lib/usePeriodParams'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import {
  DateRangeFilter,
  DateRangeMessage,
} from '@/shared/ui/date-range/DateRangeFilter'
import {
  DropdownMenu,
  type DropdownItem,
} from '@/shared/ui/dropdown-menu/DropdownMenu'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { SortMenu } from '@/shared/ui/filter-bar/SortMenu'
import { Icon } from '@/shared/ui/icon/Icon'
import { KpiCard } from '@/shared/ui/kpi-card/KpiCard'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import {
  Table,
  type TableColumn,
  type TableSort,
} from '@/shared/ui/table/Table'
import { UrgentBadge } from '@/features/sales/ui/UrgentBadge'

export type SalesOrderListScope = 'branch' | 'hq'

// 상태 선택지 순서 (흐름 순), 작성 중은 지점에만 보임
const STATUSES = [
  'DRAFT',
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'SHIPPED',
  'RECEIVED',
  'REJECTED',
  'CANCELLED',
] as const satisfies readonly SalesOrderStatus[]
const SORT_KEYS = [
  'requestedAt',
  'requestedDeliveryDate',
  'totalQuantity',
  'totalAmount',
] as const satisfies readonly SalesOrderSort[]

// 기본 정렬: 요청일 최신순 (주소에는 남기지 않음)
const DEFAULT_SORT: TableSort = { key: 'requestedAt', direction: 'desc' }
// 쪽 크기 (워크북: 10, 20, 50, 기본 20, 서버도 이 세 값만 받음)
const PAGE_SIZES = [10, 20, 50]
// 기본 기간: 오늘부터 90일 전까지 (워크북 기본값)
const DEFAULT_DAYS_AGO = 90

// 정렬 선택 상자 (값은 주소의 sort 값과 같은 "기준,방향", 빈 값은 기본)
const SORT_OPTIONS = [
  { value: '', label: '요청일 최신순' },
  { value: 'requestedAt,asc', label: '요청일 오래된 순' },
  { value: 'requestedDeliveryDate,asc', label: '도착 희망일 빠른 순' },
  { value: 'totalQuantity,desc', label: '총 수량 많은 순' },
  { value: 'totalAmount,desc', label: '총 금액 큰 순' },
]

/** 주소의 정렬 값 (예: totalAmount,desc) -> 표 정렬 상태, 잘못된 값이면 없음 */
function toSort(value: string | undefined): TableSort | undefined {
  const [key, direction] = value?.split(',') ?? []
  const sortKey = oneOf(key, SORT_KEYS)
  const sortDirection = oneOf(direction, ['asc', 'desc'] as const)
  return sortKey && sortDirection
    ? { key: sortKey, direction: sortDirection }
    : undefined
}

// 행 클릭이 액션 메뉴까지 번지지 않게
const stop = (event: SyntheticEvent) => event.stopPropagation()

// 칸 하나에 두 줄 (위 진하게, 아래 작은 회색 또는 빨강)
function TwoLine({
  main,
  sub,
  danger = false,
}: {
  main: string
  sub?: string
  danger?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate">{main}</span>
      {sub && (
        <span
          className={`text-caption ${danger ? 'font-medium text-red-fg' : 'text-sub'}`}
        >
          {sub}
        </span>
      )}
    </div>
  )
}

/**
 * 발주 요청서 목록
 * - branch (SO-04): 자기 지점만 (서버가 거름), 등록 버튼, 도착 대기 KPI, 도착 확인 액션
 * - hq (SO-01): 전체 지점, 지점 필터, 지점과 요청자 열, 지연 KPI, 검토와 출고 액션
 */
export function SalesOrderList({ scope }: { scope: SalesOrderListScope }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const user = useSessionStore((state) => state.user)
  const role = user?.role
  const branch = scope === 'branch'

  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침, 북마크해도 유지)
  const params = useListParams({ pageSizes: PAGE_SIZES })
  const statusText = params.get('status') ?? ''
  const statuses = statusText.split(',').filter(
    (value): value is SalesOrderStatus =>
      oneOf(value, STATUSES) !== undefined &&
      // 본사는 작성 중을 볼 수 없음
      (branch || value !== 'DRAFT'),
  )
  // 상태를 고르지 않으면 모든 상태를 보냄 (서버 기본값은 작성 중, 거절, 취소를 빼서 직접 보냄)
  const allStatuses = STATUSES.filter((value) => branch || value !== 'DRAFT')
  const delayed = params.get('delayed') === '1'
  const branchCode = branch ? undefined : params.get('branch')
  const rawSort = params.get('sort')
  const sort = toSort(rawSort)

  // 기간: 요청일 기준, 없으면 오늘과 90일 전 (최대 365일)
  const period = usePeriodParams(params, {
    defaultDaysAgo: DEFAULT_DAYS_AGO,
    screen: '발주 요청',
  })
  const { from, to, reversed } = period

  // 잘못된 주소 값은 무시하고 기본값으로 조회, 콘솔에 남김
  useEffect(() => {
    if (statusText.split(',').filter(Boolean).length !== statuses.length) {
      console.warn(
        `[발주 요청] 알 수 없는 상태 값을 무시했습니다: ${statusText}`,
      )
    }
    if (rawSort && !sort) {
      console.warn(`[발주 요청] 알 수 없는 정렬 값을 무시했습니다: ${rawSort}`)
    }
  }, [statusText, statuses.length, rawSort, sort])

  const { data, isPending, isError, refetch, isFetching } = useSalesOrders(
    {
      status: (statuses.length > 0 ? statuses : allStatuses).join(','),
      branchCode,
      from,
      to,
      delayed: delayed || undefined,
      keyword: params.query,
      // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
      page: params.page - 1,
      size: params.pageSize,
      sort: sort ? `${sort.key},${sort.direction}` : undefined,
    },
    { enabled: !period.invalid },
  )
  // KPI는 기간만 목록과 같이 적용 (카드를 누르면 같은 건수의 목록)
  const summary = useSalesOrderSummary(from, to, { enabled: !period.invalid })
  // 전체 요청 카드: KPI API는 거절, 취소를 빼고 세서 기간만 건 목록의 전체 건수를 씀
  const allInPeriod = useSalesOrders(
    { status: allStatuses.join(','), from, to, page: 0, size: 10 },
    { enabled: !period.invalid },
  )
  const { data: warehouses = [] } = useWarehouses()

  // 주소의 쪽 번호가 마지막 쪽보다 크면 마지막 쪽으로 (주소를 고쳐 쓴 경우)
  const totalPages = data?.totalPages ?? 0
  const { page, update } = params
  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      update(
        { page: totalPages > 1 ? String(totalPages) : undefined },
        { replace: true },
      )
    }
  }, [totalPages, page, update])

  // 지점 코드 -> 이름 (응답에는 코드만 옴)
  const branchName = (code: string) =>
    warehouses.find((warehouse) => warehouse.code === code)?.name ?? code
  const myBranchName = user ? branchName(user.tenancyCode) : undefined

  // KPI 카드: 한 상태만 고르거나 지연만 봄 (검색어, 지점은 유지)
  const showOnly = (next: { status?: SalesOrderStatus; delayed?: boolean }) =>
    params.update({
      status: next.status,
      delayed: next.delayed ? '1' : undefined,
    })
  const onlyStatus = statuses.length === 1 && !delayed ? statuses[0] : undefined
  const noFilter = statuses.length === 0 && !delayed

  const changeSort = (value?: string) => params.update({ sort: value })
  const changeTableSort = (next: TableSort) =>
    changeSort(
      next.key === DEFAULT_SORT.key && next.direction === DEFAULT_SORT.direction
        ? undefined
        : `${next.key},${next.direction}`,
    )
  const resetFilters = () => {
    period.clearNotice()
    params.reset(['status', 'delayed', 'branch', 'from', 'to'])
  }
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: salesOrderKeys.all })

  const openDetail = (order: SalesOrderSummary) =>
    navigate(`/sales-orders/${encodeURIComponent(order.soNumber)}`, {
      state: { listSearch: location.search },
    })

  // 액션 메뉴: 상태와 역할에 따라 (취소는 사유가 필요해서 상세 화면의 모달로)
  const actionItems = (
    order: SalesOrderSummary,
  ): (DropdownItem | 'divider')[] => {
    const path = `/sales-orders/${encodeURIComponent(order.soNumber)}`
    const items: (DropdownItem | 'divider')[] = [
      {
        key: 'detail',
        label: '상세 보기',
        icon: 'eye',
        onSelect: () => openDetail(order),
      },
    ]
    if (branch && order.status === 'DRAFT') {
      items.push({
        key: 'edit',
        label: '이어서 작성',
        onSelect: () => navigate(`${path}/edit`),
      })
    }
    if (branch && order.status === 'SHIPPED') {
      items.push({
        key: 'receive',
        label: '도착 확인',
        icon: 'inbox',
        onSelect: () => navigate(`${path}/receive`),
      })
    }
    if (!branch && order.status === 'REQUESTED' && canReviewSalesOrders(role)) {
      items.push({
        key: 'review',
        label: '검토 (승인, 거절)',
        icon: 'checkCircle',
        onSelect: () => openDetail(order),
      })
    }
    if (!branch && order.status === 'APPROVED' && canShipSalesOrders(role)) {
      items.push({
        key: 'ship',
        label: '출고 처리',
        icon: 'truck',
        onSelect: () => navigate(`${path}/ship`),
      })
    }
    if (
      !branch &&
      order.status === 'APPROVED' &&
      canHqCancelSalesOrders(role)
    ) {
      // 취소는 위험 항목이라 구분선 아래 마지막에 둠
      items.push('divider', {
        key: 'hqCancel',
        label: '취소',
        icon: 'ban',
        tone: 'danger',
        // 사유와 최신 version이 필요해서 상세를 열고 바로 취소 모달을 띄움
        onSelect: () =>
          navigate(path, {
            state: { listSearch: location.search, hqCancel: true },
          }),
      })
    }
    return items
  }

  const columns: TableColumn<SalesOrderSummary>[] = [
    {
      key: 'soNumber',
      header: '요청번호',
      width: 172,
      render: (order) => (
        <span className="flex items-center gap-1.5">
          <span className="font-medium whitespace-nowrap text-blueD">
            {order.soNumber}
          </span>
          {order.urgent && <UrgentBadge />}
        </span>
      ),
    },
    ...(branch
      ? []
      : [
          {
            key: 'branch',
            header: '지점',
            width: 140,
            render: (order: SalesOrderSummary) => (
              <TwoLine
                main={branchName(order.branchCode)}
                sub={order.branchCode}
              />
            ),
          },
          {
            key: 'requestedBy',
            header: '요청자',
            width: 108,
            // 1280px보다 좁으면 숨김 (상태와 메뉴가 밀려나지 않게)
            hideBelow: 'xl' as const,
            render: (order: SalesOrderSummary) => (
              <TwoLine main={order.requestedByName} sub={order.requestedBy} />
            ),
          },
        ]),
    {
      key: 'requestedAt',
      header: '요청일',
      width: 112,
      sortable: true,
      render: (order) =>
        order.requestedAt ? (
          <TwoLine
            main={order.requestedAt.slice(0, 10)}
            sub={order.requestedAt.slice(11, 16)}
          />
        ) : (
          '-'
        ),
    },
    {
      key: 'requestedDeliveryDate',
      header: '도착 희망일',
      width: 112,
      sortable: true,
      render: (order) => (
        <TwoLine
          main={order.requestedDeliveryDate ?? '-'}
          sub={order.delayed ? '지연' : undefined}
          danger
        />
      ),
    },
    {
      key: 'lineCount',
      header: '품목 수',
      width: 72,
      // 1280px보다 좁으면 숨김 (상태와 메뉴가 밀려나지 않게)
      hideBelow: 'xl',
      align: 'right',
      render: (order) => formatNumber(order.lineCount),
    },
    {
      key: 'totalQuantity',
      header: '총 수량',
      width: 80,
      // 1280px보다 좁으면 숨김 (상태와 메뉴가 밀려나지 않게)
      hideBelow: 'xl',
      align: 'right',
      sortable: true,
      // 단위가 섞이면 합칠 수 없어서 -
      render: (order) =>
        order.totalQuantity === null ? '-' : formatNumber(order.totalQuantity),
    },
    {
      key: 'totalAmount',
      header: '총 금액 (원)',
      width: 112,
      align: 'right',
      sortable: true,
      render: (order) => formatNumber(order.totalAmount),
    },
    {
      key: 'status',
      header: '상태',
      width: 100,
      render: (order) => (
        <Badge tone={SO_STATUS[order.status].tone}>
          {SO_STATUS[order.status].label}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: 56,
      render: (order) => {
        const items = actionItems(order)
        // 할 수 있는 일이 상세 보기뿐이면 메뉴를 그리지 않음 (행을 누르면 상세로 감)
        if (items.length === 1) return null
        return (
          <div onClick={stop} onKeyDown={stop}>
            <DropdownMenu
              align="end"
              width={180}
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  aria-label={`${order.soNumber} 작업`}
                  className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
                >
                  <Icon name="more" size={16} />
                </button>
              )}
              items={items}
            />
          </div>
        )
      },
    },
  ]

  // 상태 선택지에 건수를 붙임 (상태 조건만 뺀 나머지 조건의 건수)
  const counts = data?.statusCounts
  const countOf: Record<SalesOrderStatus, number | undefined> = {
    DRAFT: counts?.draft,
    REQUESTED: counts?.requested,
    APPROVING: counts?.approving,
    APPROVED: counts?.approved,
    SHIPPED: counts?.shipped,
    RECEIVED: counts?.received,
    REJECTED: counts?.rejected,
    CANCELLED: counts?.cancelled,
  }
  const statusOptions = allStatuses.map((value) => ({
    value,
    label:
      countOf[value] === undefined
        ? SO_STATUS[value].label
        : `${SO_STATUS[value].label} (${formatNumber(countOf[value])})`,
  }))

  // 지점 필터: 활성 지점 창고 (본사만, 목록은 이미 코드 순)
  const branchOptions = warehouses
    .filter((warehouse) => warehouse.type === 'BRANCH' && warehouse.active)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((warehouse) => ({
      value: warehouse.code,
      label: `${warehouse.name} (${warehouse.code})`,
    }))

  const sortValue = sort ? `${sort.key},${sort.direction}` : ''
  // 표 머리로 고른 정렬이 선택 상자에 없으면 그 값도 보여 줌
  const sortOptions = SORT_OPTIONS.some((option) => option.value === sortValue)
    ? SORT_OPTIONS
    : [...SORT_OPTIONS, { value: sortValue, label: '표에서 고른 정렬' }]

  const kpi = summary.data
  const total = data?.totalElements ?? 0

  return (
    <>
      <PageHeader
        title={branch ? '내 지점 발주 요청' : '발주 요청'}
        badges={
          branch && myBranchName ? (
            <Badge tone="blue">{myBranchName}</Badge>
          ) : (
            !branch && <Badge tone="gray">본사</Badge>
          )
        }
        description={
          branch
            ? '본사에 보낸 발주 요청의 진행을 확인하고, 도착한 부품을 확인합니다.'
            : '전체 지점의 발주 요청을 검토하고 승인, 출고를 처리합니다.'
        }
        actions={
          <>
            <Button
              icon="refresh"
              busy={
                (isFetching && !isPending) ||
                summary.isFetching ||
                allInPeriod.isFetching
              }
              onClick={refresh}
            >
              새로고침
            </Button>
            {branch && (
              <Button
                variant="primary"
                icon="plus"
                onClick={() => navigate('/sales-orders/new')}
              >
                발주 요청 등록
              </Button>
            )}
          </>
        }
      />
      {/* 기간 안의 현황, 카드를 누르면 그 조건으로 표를 거름 */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard
          label="전체 요청"
          value={allInPeriod.data?.totalElements}
          sub={branch ? '작성 중, 거절, 취소 포함' : '거절, 취소 포함'}
          active={noFilter}
          onClick={() => showOnly({})}
        />
        <KpiCard
          label="승인 대기"
          value={kpi?.requested}
          sub={branch ? '본사 검토 중' : '검토가 필요한 요청'}
          tone={!branch && kpi?.requested ? 'blue' : undefined}
          active={onlyStatus === 'REQUESTED'}
          onClick={() => showOnly({ status: 'REQUESTED' })}
        />
        <KpiCard
          label="출고 대기"
          value={kpi?.approved}
          sub="승인 완료, 출고 전"
          tone={!branch && kpi?.approved ? 'blue' : undefined}
          active={onlyStatus === 'APPROVED'}
          onClick={() => showOnly({ status: 'APPROVED' })}
        />
        {branch ? (
          <KpiCard
            label="도착 대기"
            value={kpi?.shipped}
            sub="출고 완료, 도착 확인 전"
            tone={kpi?.shipped ? 'blue' : undefined}
            active={onlyStatus === 'SHIPPED'}
            onClick={() => showOnly({ status: 'SHIPPED' })}
          />
        ) : (
          <KpiCard
            label="지연"
            value={kpi?.delayed}
            sub="도착 희망일이 지났는데 미도착"
            tone={kpi?.delayed ? 'red' : undefined}
            active={delayed && statuses.length === 0}
            onClick={() => showOnly({ delayed: true })}
          />
        )}
      </div>

      <FilterBar
        search={{
          value: params.keyword,
          onChange: params.setKeyword,
          placeholder: branch
            ? '요청번호 또는 부품명, 부품코드 검색'
            : '요청번호, 부품, 지점 코드 검색',
        }}
        multiFilters={[
          {
            key: 'status',
            label: '상태',
            options: statusOptions,
            values: statuses,
            onChange: (values) => params.update({ status: values.join(',') }),
          },
        ]}
        filters={[
          ...(branch
            ? []
            : [
                {
                  key: 'branch',
                  label: '지점',
                  value: branchCode && branchName(branchCode),
                  options: branchOptions,
                  onSelect: (value: string) => params.update({ branch: value }),
                  onClear: () => params.update({ branch: undefined }),
                },
              ]),
        ]}
        toggles={[
          {
            key: 'delayed',
            label: '지연만 보기',
            checked: delayed,
            onChange: (checked) =>
              params.update({ delayed: checked ? '1' : undefined }),
          },
        ]}
        onResetAll={resetFilters}
        right={
          <div className="flex items-center gap-2">
            <DateRangeFilter
              from={from}
              to={to}
              reversed={reversed}
              onFromChange={period.changeFrom}
              onToChange={period.changeTo}
            />
            <SortMenu
              options={sortOptions}
              value={sortValue}
              onChange={(value) => changeSort(value || undefined)}
            />
          </div>
        }
      />
      <DateRangeMessage reversed={reversed} notice={period.notice} />

      {reversed ? (
        <StateView
          icon="calendar"
          title="기간을 다시 골라 주세요"
          description="시작일이 종료일보다 늦어서 조회하지 않았습니다."
          actions={<Button onClick={resetFilters}>기간 초기화</Button>}
        />
      ) : isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="발주 요청 목록을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Table
            columns={columns}
            rows={data?.content ?? []}
            rowKey={(order) => order.soNumber}
            sort={sort ?? DEFAULT_SORT}
            onSortChange={changeTableSort}
            rowTone={(order) => (order.delayed ? 'warn' : undefined)}
            onRowClick={openDetail}
            loading={isPending}
            empty={
              <StateView
                icon="search"
                title="조건에 맞는 발주 요청이 없습니다"
                description={`요청일 ${from} ~ ${to} 기간입니다.`}
                actions={
                  <>
                    <Button onClick={resetFilters}>필터 초기화</Button>
                    {branch && (
                      <Button
                        variant="primary"
                        icon="plus"
                        onClick={() => navigate('/sales-orders/new')}
                      >
                        발주 요청 등록
                      </Button>
                    )}
                  </>
                }
              />
            }
          />
          {/* 0건이면 쪽 번호 없이 건수만 */}
          {total > 0 ? (
            <Pagination
              page={params.page}
              pageSize={params.pageSize}
              pageSizeOptions={params.pageSizes}
              total={total}
              onPageChange={params.setPage}
              onPageSizeChange={params.setPageSize}
            />
          ) : (
            !isPending && <span className="text-caption text-sub">총 0건</span>
          )}
        </div>
      )}
    </>
  )
}
