// PO-01 구매주문 목록
import {
  usePurchaseOrders,
  usePurchaseOrderSummary,
} from '@/features/procurement/api/purchaseOrders'
import { useVendors } from '@/features/procurement/api/vendors'
import {
  arrivalNote,
  isDelayed,
  PO_STATUS,
} from '@/features/procurement/model/purchaseOrder'
import type {
  PurchaseOrderStatus,
  PurchaseOrderSummary,
} from '@/features/procurement/model/types'
import { recentMonths, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { KpiCard } from '@/shared/ui/kpi-card/KpiCard'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { useLocation, useNavigate } from 'react-router'
// 상태 선택지 순서 (흐름 순), 고르지 않으면 전체
// 서버가 상태를 하나만 받아서 하나만 고름 (여러 개를 받게 되면 MultiFilter로 바꿈)
const STATUSES = [
  'DRAFT',
  'CONFIRMED',
  'RECEIVING',
  'RECEIVED',
  'CANCELLED',
] as const satisfies readonly PurchaseOrderStatus[]

// 작성일 기간 필터 (값은 개월 수)
const PERIOD_OPTIONS = [
  { value: '1', label: '최근 1개월' },
  { value: '3', label: '최근 3개월' },
  { value: '6', label: '최근 6개월' },
  { value: '12', label: '최근 1년' },
]

// 칸 하나에 두 줄 (위 진하게, 아래 작은 회색 or 빨강)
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
    <div className="flex flex-col">
      <span>{main}</span>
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

export function PurchaseOrderListPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침해도 유지)
  const params = useListParams()
  const status = oneOf(params.get('status'), STATUSES)
  const vendorCode = params.get('vendor')
  // 기간 필터 (개월 수 문자열, 없으면 전체 기간)
  const period = oneOf(
    params.get('period'),
    PERIOD_OPTIONS.map((option) => option.value),
  )
  const range = period ? recentMonths(Number(period)) : undefined
  const todayString = today()

  const { data, isPending, isError, refetch, isFetching } = usePurchaseOrders({
    status,
    vendorCode,
    from: range?.from,
    to: range?.to,
    keyword: params.query,
    // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
    page: params.page - 1,
    size: params.pageSize,
  })
  const summary = usePurchaseOrderSummary()
  // 공급사 필터 목록 (지난 발주 찾을 수 있게 비활성 공급사 포함)
  const vendors = useVendors({ page: 0, size: 100 })
  const vendorOptions = (vendors.data?.content ?? []).map((vendor) => ({
    value: vendor.code,
    label: `${vendor.name} (${vendor.code})`,
  }))
  // 상태 선택지에 건수를 붙임 (상태 조건만 뺀 나머지 조건의 건수)
  const counts = data?.statusCounts
  const countOf: Record<PurchaseOrderStatus, number | undefined> = {
    DRAFT: counts?.draft,
    CONFIRMED: counts?.confirmed,
    RECEIVING: counts?.receiving,
    RECEIVED: counts?.received,
    CANCELLED: counts?.cancelled,
  }
  const statusOptions = STATUSES.map((value) => ({
    value,
    label:
      countOf[value] === undefined
        ? PO_STATUS[value].label
        : `${PO_STATUS[value].label} (${formatNumber(countOf[value])})`,
  }))

  const columns: TableColumn<PurchaseOrderSummary>[] = [
    {
      key: 'poNumber',
      header: '구매주문 번호',
      width: 128,
      render: (order) => (
        <span className="font-medium text-blueD">{order.poNumber}</span>
      ),
    },
    {
      key: 'vendor',
      header: '공급사',
      width: 200,
      render: (order) => order.vendorName,
    },
    {
      key: 'lineCount',
      header: '품목 수',
      width: 64,
      align: 'right',
      render: (order) => formatNumber(order.lineCount),
    },
    {
      key: 'totalAmount',
      header: '총액 (원, 부가세 별도)',
      width: 160,
      align: 'right',
      render: (order) => formatNumber(order.totalAmount),
    },
    {
      key: 'status',
      header: '상태',
      width: 88,
      render: (order) => (
        <Badge tone={PO_STATUS[order.status].tone}>
          {PO_STATUS[order.status].label}
        </Badge>
      ),
    },
    {
      key: 'expectedArrival',
      header: '납기 희망일',
      width: 168,
      render: (order) => (
        <TwoLine
          main={order.expectedArrival ?? '-'}
          sub={arrivalNote(order, todayString)}
          danger={isDelayed(order, todayString)}
        />
      ),
    },
    {
      key: 'createdBy',
      header: '작성자',
      width: 120,
      render: (order) => (
        <TwoLine main={order.createdByName} sub={order.createdBy} />
      ),
    },
  ]

  // 조건이 바뀌면 첫 쪽부터 다시 봄 (고르지 않은 전체는 주소에서 뺌)
  const changeStatus = (value?: string) =>
    params.update({ status: oneOf(value, STATUSES) })
  const changeVendor = (value?: string) => params.update({ vendor: value })
  const changePeriod = (value?: string) => params.update({ period: value })

  return (
    <>
      <PageHeader
        title="구매주문"
        description="공급사에 보내는 구매주문을 작성하고 입고를 처리합니다."
        actions={
          <>
            <Button
              icon="refresh"
              busy={isFetching && !isPending}
              onClick={() => {
                refetch()
                summary.refetch()
              }}
            >
              새로고침
            </Button>
            <Button
              variant="primary"
              icon="plus"
              onClick={() => navigate('/purchase-orders/new')}
            >
              구매주문 작성
            </Button>
          </>
        }
      />

      {/* 검색 조건과 관계없는 전체 현황 */}
      <div className="grid grid-cols-4 gap-3">
        {/* 순서: 전체 → 작성 중 → 확정 → 납기 지연 (일이 진행되는 순서, 주의할 지연은 끝에) */}
        {/* 상태를 고르지 않은 전체 (취소 포함)와 헷갈리지 않게 이름을 다르게 */}
        <KpiCard
          label="취소 제외"
          value={summary.data?.activeTotal}
          sub="작성 중부터 입고 완료까지"
        />
        <KpiCard
          label="작성 중"
          value={summary.data?.draft}
          sub="확정 전 임시 저장"
        />
        <KpiCard
          label="확정 (입고 대기)"
          value={summary.data?.confirmed}
          sub="공급사에 보낸 주문"
        />
        <KpiCard
          label="납기 지연"
          value={summary.data?.delayed}
          sub="확정 후 납기 희망일 경과"
          tone={summary.data?.delayed ? 'red' : undefined}
        />
      </div>

      <FilterBar
        search={{
          value: params.keyword,
          onChange: params.setKeyword,
          placeholder: '번호 또는 공급사 검색',
        }}
        filters={[
          {
            key: 'status',
            label: '상태',
            value: statusOptions.find((option) => option.value === status)
              ?.label,
            options: statusOptions,
            onSelect: changeStatus,
            onClear: () => changeStatus(undefined),
          },
          {
            key: 'vendor',
            label: '공급사',
            value: vendorOptions.find((option) => option.value === vendorCode)
              ?.label,
            options: vendorOptions,
            onSelect: changeVendor,
            onClear: () => changeVendor(undefined),
          },
          {
            key: 'period',
            label: '기간',
            value: PERIOD_OPTIONS.find((option) => option.value === period)
              ?.label,
            options: PERIOD_OPTIONS,
            onSelect: changePeriod,
            onClear: () => changePeriod(undefined),
          },
        ]}
        onResetAll={() => params.reset(['status', 'vendor', 'period'])}
      />

      {isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="구매주문 목록을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.content ?? []}
            rowKey={(order) => order.poNumber}
            rowTone={(order) =>
              isDelayed(order, todayString) ? 'warn' : undefined
            }
            onRowClick={(order) =>
              navigate(`/purchase-orders/${order.poNumber}`, {
                state: { listSearch: location.search },
              })
            }
            loading={isPending}
            empty="조건에 맞는 구매주문이 없습니다."
          />
          <Pagination
            page={params.page}
            pageSize={params.pageSize}
            total={data?.totalElements ?? 0}
            loading={isPending}
            onPageChange={params.setPage}
            onPageSizeChange={params.setPageSize}
          />
        </>
      )}
    </>
  )
}
