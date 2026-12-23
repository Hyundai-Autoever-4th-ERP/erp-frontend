// IV-01 재고 조회 (본사, 지점 공용)

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import {
  stockKeys,
  useStocks,
  useStockSummary,
} from '@/features/inventory/api/stocks'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { STOCK_STATUS } from '@/features/inventory/model/labels'
import { canAdjustStock } from '@/features/inventory/model/permissions'
import type {
  Stock,
  StockSort,
  StockStatus,
} from '@/features/inventory/model/types'
import { ItemStockPanel } from '@/features/inventory/ui/ItemStockPanel'
import {
  StockAdjustModal,
  type AdjustTarget,
} from '@/features/inventory/ui/StockAdjustModal'
import { ItemPicker } from '@/features/item/ui/ItemPicker'
import { addDays, toDateTime, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { isBranchRole } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { SortMenu } from '@/shared/ui/filter-bar/SortMenu'
import { KpiCard } from '@/shared/ui/kpi-card/KpiCard'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import {
  Table,
  type TableColumn,
  type TableSort,
} from '@/shared/ui/table/Table'
import { toast } from '@/shared/ui/toast/toastStore'

const STATUSES = ['OK', 'WARN', 'GONE', 'OVER'] as const
const SORT_KEYS = [
  'ITEM_NAME',
  'SKU',
  'WAREHOUSE',
  'CURRENT_STOCK',
  'SAFETY_STOCK',
  'SAFETY_RATIO',
  'STATUS',
  'LAST_ADJUSTED_AT',
] as const satisfies readonly StockSort[]
// 쪽 크기 (워크북 IV-01: 10, 20, 50, 기본 20)
const PAGE_SIZES = [10, 20, 50]
// 검색어 최대 길이 (서버도 50자 넘으면 400)
const MAX_KEYWORD = 50

// 정렬 선택 상자 (값은 주소의 sort 값과 같은 "기준,방향", 빈 값은 기본 부품명순)
const SORT_OPTIONS = [
  { value: '', label: '부품명순' },
  { value: 'CURRENT_STOCK,desc', label: '현재고 많은 순' },
  { value: 'CURRENT_STOCK,asc', label: '현재고 적은 순' },
  { value: 'SAFETY_RATIO,asc', label: '안전재고 대비 낮은 순' },
  { value: 'LAST_ADJUSTED_AT,desc', label: '최근 조정일 순' },
]

/** 주소의 정렬 값 (예: CURRENT_STOCK,desc) -> 표 정렬 상태, 잘못된 값이면 없음 */
function toSort(value: string | undefined): TableSort | undefined {
  const [key, direction] = value?.split(',') ?? []
  const sortKey = oneOf(key, SORT_KEYS)
  const sortDirection = oneOf(direction, ['asc', 'desc'] as const)
  return sortKey && sortDirection
    ? { key: sortKey, direction: sortDirection }
    : undefined
}

// 표의 열 (key는 서버 정렬 기준 이름과 같음, 정렬할 수 있는 열만 sortable)
const COLUMNS: TableColumn<Stock>[] = [
  {
    key: 'SKU',
    header: '부품코드',
    width: 150,
    sortable: true,
    // 긴 코드는 한 줄로 자르고 마우스를 올리면 전체
    render: (stock) => (
      <span className="block truncate" title={stock.sku}>
        {stock.sku}
      </span>
    ),
  },
  {
    key: 'ITEM_NAME',
    header: '부품명',
    width: 180,
    sortable: true,
    render: (stock) => (
      <span className="block truncate" title={stock.itemName ?? undefined}>
        {stock.itemName ?? '-'}
      </span>
    ),
  },
  {
    key: 'WAREHOUSE',
    header: '창고',
    width: 136,
    sortable: true,
    render: (stock) => (
      <div className="flex flex-col">
        <span className="truncate">{stock.warehouseName}</span>
        {/* 표가 좁아져도 코드는 한 줄로 (부품명 칸이 대신 줄어듦) */}
        <span className="text-caption whitespace-nowrap text-ter">
          {stock.warehouseCode}
        </span>
      </div>
    ),
  },
  {
    key: 'CURRENT_STOCK',
    header: '현재고',
    width: 84,
    align: 'right',
    sortable: true,
    render: (stock) => formatNumber(stock.currentStock),
  },
  {
    key: 'SAFETY_STOCK',
    header: '안전재고',
    width: 92,
    align: 'right',
    sortable: true,
    // 0은 미설정
    render: (stock) =>
      stock.safetyStock > 0 ? formatNumber(stock.safetyStock) : '-',
  },
  {
    key: 'STATUS',
    header: '상태',
    width: 76,
    sortable: true,
    render: (stock) => (
      <Badge tone={STOCK_STATUS[stock.status].tone}>
        {STOCK_STATUS[stock.status].label}
      </Badge>
    ),
  },
  {
    key: 'LAST_ADJUSTED_AT',
    header: '최근 조정일',
    width: 124,
    sortable: true,
    render: (stock) =>
      stock.lastAdjustedAt ? toDateTime(stock.lastAdjustedAt) : '-',
  },
]

export function InventoryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const role = useSessionStore((state) => state.user?.role)
  // 지점 사용자는 서버가 자기 창고만 주므로 창고 선택을 숨김
  const branch = role !== undefined && isBranchRole(role)
  // 상세 패널에 연 재고 행 (다른 쪽으로 넘어가도 패널은 유지)
  const [selected, setSelected] =
    useState<Pick<Stock, 'id' | 'sku' | 'warehouseCode'>>()
  // 재고 조정 모달 (상단 버튼은 빈 값, 상세 패널은 부품과 창고를 채움), 닫혀 있으면 undefined
  const [adjusting, setAdjusting] = useState<{
    item?: AdjustTarget
    warehouseCode?: string
  }>()
  const canAdjust = canAdjustStock(role)

  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침, 북마크해도 유지)
  const params = useListParams({ pageSizes: PAGE_SIZES })
  const rawStatus = params.get('status')
  const rawSort = params.get('sort')
  const status = oneOf(rawStatus, STATUSES)
  const sort = toSort(rawSort)
  const warehouseCodes = branch
    ? []
    : (params.get('warehouses')?.split(',').filter(Boolean) ?? [])

  // 잘못된 주소 값은 무시하고 기본값으로 조회, 콘솔에 남김
  useEffect(() => {
    if (rawStatus && !status) {
      console.warn(
        `[재고 조회] 알 수 없는 상태 값을 무시했습니다: ${rawStatus}`,
      )
    }
    if (rawSort && !sort) {
      console.warn(`[재고 조회] 알 수 없는 정렬 값을 무시했습니다: ${rawSort}`)
    }
  }, [rawStatus, status, rawSort, sort])

  const { data, isPending, isError, refetch, isFetching } = useStocks({
    keyword: params.query,
    warehouseCodes:
      warehouseCodes.length > 0 ? warehouseCodes.join(',') : undefined,
    status,
    sort: sort?.key as StockSort | undefined,
    direction: sort ? (sort.direction === 'asc' ? 'ASC' : 'DESC') : undefined,
    // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
    page: params.page - 1,
    size: params.pageSize,
  })
  const summary = useStockSummary()
  const { data: warehouses = [] } = useWarehouses()

  // KPI를 못 불러오면 카드는 -로 두고 한 번 알림
  useEffect(() => {
    if (summary.isError) {
      toast.danger(
        '재고 현황을 불러오지 못했습니다. 새로고침을 눌러 다시 시도하세요.',
      )
    }
  }, [summary.isError])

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

  const changeStatus = (value?: StockStatus) => params.update({ status: value })
  const changeSort = (value?: string) => params.update({ sort: value })
  const resetFilters = () => params.reset(['warehouses', 'status'])

  // 같은 행을 다시 누르면 선택 해제
  const selectRow = (stock: Stock) =>
    setSelected((prev) =>
      prev?.id === stock.id
        ? undefined
        : { id: stock.id, sku: stock.sku, warehouseCode: stock.warehouseCode },
    )

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: stockKeys.all })

  const sortValue = sort ? `${sort.key},${sort.direction}` : ''
  // 표 머리로 고른 정렬이 선택 상자에 없으면 그 값도 보여 줌
  const sortOptions = SORT_OPTIONS.some((option) => option.value === sortValue)
    ? SORT_OPTIONS
    : [...SORT_OPTIONS, { value: sortValue, label: '표에서 고른 정렬' }]

  const warehouseOptions = warehouses.map((warehouse) => ({
    value: warehouse.code,
    label: `${warehouse.name} (${warehouse.code})`,
  }))

  const total = data?.totalElements ?? 0

  return (
    <>
      <PageHeader
        title="재고 조회"
        description={
          branch
            ? '우리 지점 창고의 재고를 조회합니다. 부품을 고르면 창고별 재고와 최근 이동을 봅니다.'
            : '전사 창고의 재고를 조회합니다. 부품을 고르면 창고별 재고와 최근 이동을 봅니다.'
        }
        actions={
          <>
            <Button
              icon="refresh"
              busy={(isFetching && !isPending) || summary.isFetching}
              onClick={refresh}
            >
              새로고침
            </Button>
            {canAdjust && (
              <Button
                variant="primary"
                icon="plus"
                onClick={() => setAdjusting({})}
              >
                재고 조정
              </Button>
            )}
          </>
        }
      />

      {/* 검색 조건과 관계없는 현황, 카드를 누르면 그 상태로 표를 거름 (검색어, 창고는 유지) */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard
          label="총 SKU"
          value={summary.data?.totalSkuCount}
          sub={
            branch
              ? '우리 창고에 재고가 있는 활성 부품'
              : '재고가 등록된 활성 부품'
          }
          active={status === undefined}
          onClick={() => changeStatus(undefined)}
        />
        <KpiCard
          label="부족 재고"
          value={summary.data?.lowStockCount}
          // 대시보드의 부족 재고는 SKU 수라 단위를 밝힘 (여기는 창고마다 한 건)
          sub="안전재고 미만, 창고별 건수"
          tone={summary.data?.lowStockCount ? 'red' : undefined}
          active={status === 'WARN'}
          onClick={() => changeStatus('WARN')}
        />
        <KpiCard
          label="무재고"
          value={summary.data?.outOfStockCount}
          sub="현재고 0, 창고별 건수"
          tone={summary.data?.outOfStockCount ? 'red' : undefined}
          active={status === 'GONE'}
          onClick={() => changeStatus('GONE')}
        />
        <KpiCard
          label="최근 7일 조정"
          value={summary.data?.recentAdjustmentCount}
          sub="오늘 포함 7일"
          // 재고 표로는 거를 수 없어서 재고 이력 화면으로 (유형 조정, 오늘 포함 7일)
          onClick={() =>
            navigate(
              `/inventory/history?types=ADJUST&from=${addDays(today(), -6)}`,
            )
          }
        />
      </div>

      <FilterBar
        search={{
          value: params.keyword,
          onChange: (value) => params.setKeyword(value.slice(0, MAX_KEYWORD)),
          placeholder: '부품명 또는 부품코드 검색',
        }}
        multiFilters={
          branch
            ? []
            : [
                {
                  key: 'warehouses',
                  label: '창고',
                  options: warehouseOptions,
                  values: warehouseCodes,
                  onChange: (values) =>
                    params.update({ warehouses: values.join(',') }),
                },
              ]
        }
        filters={[
          {
            key: 'status',
            label: '상태',
            value: status && STOCK_STATUS[status].label,
            options: STATUSES.map((value) => ({
              value,
              label: STOCK_STATUS[value].label,
            })),
            onSelect: (value) => changeStatus(oneOf(value, STATUSES)),
            onClear: () => changeStatus(undefined),
          },
        ]}
        onResetAll={resetFilters}
        right={
          <SortMenu
            options={sortOptions}
            value={sortValue}
            onChange={(value) => changeSort(value || undefined)}
          />
        }
      />

      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {isError ? (
            <StateView
              icon="alert"
              tone="red"
              title="재고를 불러오지 못했습니다"
              description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
              actions={<Button onClick={() => refetch()}>다시 시도</Button>}
            />
          ) : (
            <>
              <Table
                columns={COLUMNS}
                rows={data?.content ?? []}
                rowKey={(stock) => stock.id}
                sort={sort}
                onSortChange={(next) =>
                  changeSort(`${next.key},${next.direction}`)
                }
                onSortClear={() => changeSort(undefined)}
                onRowClick={selectRow}
                arrowSelect
                rowTone={(stock) =>
                  stock.id === selected?.id ? 'selected' : undefined
                }
                loading={isPending}
                empty={
                  <StateView
                    icon="search"
                    title="검색 결과가 없습니다"
                    actions={
                      <Button onClick={resetFilters}>필터 초기화</Button>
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
                !isPending && (
                  <span className="text-caption text-sub">총 0건</span>
                )
              )}
            </>
          )}
        </div>

        {/* 1440px보다 좁아 패널이 표 위에 뜰 때는 뒤를 옅게 흐려 구분, 흐린 곳을 누르면 닫힘 */}
        {selected && (
          <div
            aria-hidden="true"
            onClick={() => setSelected(undefined)}
            className="fixed inset-0 z-20 bg-ink/20 min-[90rem]:hidden"
          />
        )}
        {/*
          상세 패널: 1440px 이상이면 표 옆에 붙고 (고르기 전에는 안내 자리), 그보다 좁으면 고른 뒤에만 오른쪽에 떠서 표 폭을 줄이지 않음
           화면 높이를 넘으면 패널 본문만 스크롤 (제목과 아래 버튼은 고정), 부품이 바뀌면 새로 그려서 스크롤도 맨 위로
        */}
        <div
          key={selected?.sku ?? 'none'}
          className={`w-95 shrink-0 flex-col rounded-card min-[90rem]:sticky min-[90rem]:top-4 min-[90rem]:flex min-[90rem]:max-h-[calc(100dvh-7rem)] min-[90rem]:shadow-none ${selected ? 'fixed top-20 right-4 z-30 flex max-h-[calc(100dvh-6rem)] shadow-xl' : 'hidden'}`}
        >
          <ItemStockPanel
            sku={selected?.sku}
            onClose={() => setSelected(undefined)}
            onAdjust={
              canAdjust
                ? (item) =>
                    setAdjusting({
                      item: { sku: item.sku, name: item.itemName },
                      warehouseCode: selected?.warehouseCode,
                    })
                : undefined
            }
            actions={
              selected && (
                <Button
                  icon="history"
                  onClick={() =>
                    navigate(
                      `/inventory/history?sku=${encodeURIComponent(selected.sku)}`,
                    )
                  }
                >
                  전체 이력 보기
                </Button>
              )
            }
          />
        </div>
      </div>

      {adjusting && (
        <StockAdjustModal
          initial={
            adjusting.item
              ? { item: adjusting.item, warehouseCode: adjusting.warehouseCode }
              : undefined
          }
          renderItemPicker={(onPick) => (
            <ItemPicker
              placeholder="부품명 또는 부품코드로 검색"
              onPick={(item) => onPick({ sku: item.sku, name: item.name })}
            />
          )}
          onClose={() => setAdjusting(undefined)}
        />
      )}
    </>
  )
}
