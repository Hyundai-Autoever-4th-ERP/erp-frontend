// IV-03 재고 이력 (전원, 지점은 자기 창고만)

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useMovements } from '@/features/inventory/api/movements'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import {
  ADJUSTMENT_REASON_LABEL,
  MOVEMENT_TYPE_LABEL,
  MOVEMENT_TYPE_TONE,
} from '@/features/inventory/model/labels'
import type {
  Movement,
  MovementSort,
  MovementType,
} from '@/features/inventory/model/types'
import { addDays, daysBetween, toDateTime, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { isBranchRole } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import {
  Table,
  type TableColumn,
  type TableSort,
} from '@/shared/ui/table/Table'

const MOVEMENT_TYPES = ['INBOUND', 'OUTBOUND', 'ADJUST', 'TRANSFER'] as const
const SORT_KEYS = [
  'CREATED_AT',
  'SKU',
  'WAREHOUSE',
  'MOVEMENT_TYPE',
  'QUANTITY',
  'PERFORMED_BY',
] as const satisfies readonly MovementSort[]
// 기본 정렬: 일시 내림차순 (주소에는 남기지 않음)
const DEFAULT_SORT: TableSort = { key: 'CREATED_AT', direction: 'desc' }
// 쪽 크기 (워크북 IV-03: 20, 50, 100, 기본 50)
const PAGE_SIZES = [20, 50, 100]
const DEFAULT_PAGE_SIZE = 50
// 검색어 최대 길이 (서버도 100자 넘으면 400)
const MAX_KEYWORD = 100
// 기본 기간: 종료일 30일 전부터
const DEFAULT_DAYS = 30
// 최대 기간: 시작일, 종료일 포함 365일 (서버도 넘으면 400)
const MAX_DAYS = 365
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** yyyy-MM-dd 형식의 실제 있는 날짜인지 (2026-02-30 같은 값은 거름) */
function isDate(value: string | undefined): value is string {
  return (
    value !== undefined &&
    DATE_PATTERN.test(value) &&
    addDays(value, 0) === value
  )
}

/** 주소의 정렬 값 (예: QUANTITY,asc) -> 표 정렬 상태, 잘못된 값이면 없음 */
function toSort(value: string | undefined): TableSort | undefined {
  const [key, direction] = value?.split(',') ?? []
  const sortKey = oneOf(key, SORT_KEYS)
  const sortDirection = oneOf(direction, ['asc', 'desc'] as const)
  return sortKey && sortDirection
    ? { key: sortKey, direction: sortDirection }
    : undefined
}

/** 원천 문서 링크 (새 탭, 워크북: 원천 화면은 새 탭으로) */
function SourceLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-blueD underline-offset-2 hover:underline"
    >
      {children}
    </Link>
  )
}

/** 사유, 원천 칸: 구매주문, 판매주문은 상세로 가는 링크, 조정은 사유와 조정 번호 */
function renderSource(movement: Movement) {
  const ref = movement.referenceNo
  // 초기 재고 등록은 조정 유형으로 남지만 사유가 없음
  if (ref === 'INITIAL-STOCK') return '초기 재고'
  if (movement.movementType === 'ADJUST') {
    return (
      <div className="flex min-w-0 flex-col" title={movement.memo ?? undefined}>
        <span className="truncate">
          조정 (
          {movement.reason
            ? ADJUSTMENT_REASON_LABEL[movement.reason]
            : '사유 없음'}
          )
        </span>
        {ref && <span className="text-caption text-ter">{ref}</span>}
      </div>
    )
  }
  if (ref?.startsWith('PO-')) {
    return (
      <span className="flex items-center gap-1.5">
        <span className="text-sub">구매 입고</span>
        <SourceLink to={`/purchase-orders/${encodeURIComponent(ref)}`}>
          {ref}
        </SourceLink>
      </span>
    )
  }
  if (ref?.startsWith('SO-')) {
    return (
      <span className="flex items-center gap-1.5">
        <span className="text-sub">
          {movement.movementType === 'INBOUND' ? '지점 입고' : '판매 출고'}
        </span>
        <SourceLink to={`/sales-orders/${encodeURIComponent(ref)}`}>
          {ref}
        </SourceLink>
      </span>
    )
  }
  return ref ?? '-'
}

// 표의 열 (key는 서버 정렬 기준 이름과 같음, 사유와 원천은 정렬 불가)
const COLUMNS: TableColumn<Movement>[] = [
  {
    key: 'CREATED_AT',
    header: '일시',
    width: 136,
    sortable: true,
    render: (movement) => toDateTime(movement.createdAt),
  },
  {
    key: 'SKU',
    header: '부품',
    sortable: true,
    // 이름 위, 코드 아래 (정렬은 코드 순)
    render: (movement) => (
      <div className="flex min-w-0 flex-col">
        <span
          className="truncate text-text"
          title={movement.itemName ?? undefined}
        >
          {movement.itemName ?? '이름 없는 부품'}
        </span>
        <span className="truncate text-caption text-ter">{movement.sku}</span>
      </div>
    ),
  },
  {
    key: 'WAREHOUSE',
    header: '창고',
    width: 136,
    sortable: true,
    render: (movement) => (
      <div className="flex flex-col">
        <span className="truncate">{movement.warehouseName}</span>
        <span className="text-caption text-ter">{movement.warehouseCode}</span>
      </div>
    ),
  },
  {
    key: 'MOVEMENT_TYPE',
    header: '유형',
    width: 76,
    sortable: true,
    render: (movement) => (
      <Badge tone={MOVEMENT_TYPE_TONE[movement.movementType]}>
        {MOVEMENT_TYPE_LABEL[movement.movementType]}
      </Badge>
    ),
  },
  {
    key: 'QUANTITY',
    header: '수량',
    width: 84,
    align: 'right',
    sortable: true,
    render: (movement) => (
      <span
        className={`font-medium ${movement.quantityChange < 0 ? 'text-red-fg' : 'text-blueD'}`}
      >
        {movement.quantityChange > 0 ? '+' : ''}
        {formatNumber(movement.quantityChange)}
      </span>
    ),
  },
  {
    key: 'source',
    header: '사유, 원천',
    width: 220,
    render: renderSource,
  },
  {
    key: 'PERFORMED_BY',
    header: '담당자',
    width: 96,
    sortable: true,
    render: (movement) =>
      movement.performedBy === 'SYSTEM' ? '시스템' : movement.performedBy,
  },
]

export function InventoryHistoryPage() {
  const queryClient = useQueryClient()
  const role = useSessionStore((state) => state.user?.role)
  // 지점 사용자는 서버가 자기 창고만 주므로 창고 선택을 숨김
  const branch = role !== undefined && isBranchRole(role)
  // 기간을 365일로 자르거나 맞췄을 때 날짜 칸 아래 안내
  const [periodNotice, setPeriodNotice] = useState<string>()

  // 검색 조건은 주소에 둠 (재고 조회의 "전체 이력 보기"는 ?sku=로 들어옴)
  const params = useListParams({
    pageSizes: PAGE_SIZES,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  })
  const sku = params.get('sku')
  const typesText = params.get('types') ?? ''
  const types = typesText
    .split(',')
    .filter(
      (value): value is MovementType =>
        oneOf(value, MOVEMENT_TYPES) !== undefined,
    )
  const rawSort = params.get('sort')
  const sort = toSort(rawSort)
  const warehouseCodes = branch
    ? []
    : (params.get('warehouses')?.split(',').filter(Boolean) ?? [])

  // 기간: 없으면 오늘과 그 30일 전, 잘못된 날짜는 무시
  const rawFrom = params.get('from')
  const rawTo = params.get('to')
  const to = isDate(rawTo) ? rawTo : today()
  const from = isDate(rawFrom) ? rawFrom : addDays(to, -DEFAULT_DAYS)
  const reversed = from > to
  const tooLong = !reversed && daysBetween(from, to) >= MAX_DAYS

  // 잘못된 주소 값은 무시하고 기본값으로 조회, 콘솔에 남김
  useEffect(() => {
    if (typesText.split(',').filter(Boolean).length !== types.length) {
      console.warn(
        `[재고 이력] 알 수 없는 유형 값을 무시했습니다: ${typesText}`,
      )
    }
    if (rawSort && !sort) {
      console.warn(`[재고 이력] 알 수 없는 정렬 값을 무시했습니다: ${rawSort}`)
    }
    if (rawFrom && !isDate(rawFrom)) {
      console.warn(`[재고 이력] 잘못된 시작일을 무시했습니다: ${rawFrom}`)
    }
    if (rawTo && !isDate(rawTo)) {
      console.warn(`[재고 이력] 잘못된 종료일을 무시했습니다: ${rawTo}`)
    }
  }, [typesText, types.length, rawSort, sort, rawFrom, rawTo])

  // 주소로 365일보다 긴 기간이 들어오면 시작일을 잘라서 주소를 고침 (날짜 칸에서 고른 경우는 changeFrom, changeTo가 안내)
  const { update } = params
  useEffect(() => {
    if (!tooLong) return
    const clamped = addDays(to, -(MAX_DAYS - 1))
    console.warn(
      `[재고 이력] 최대 365일이라 시작일을 ${clamped}로 맞췄습니다: ${from}`,
    )
    update({ from: clamped }, { replace: true })
  }, [tooLong, from, to, update])

  const effectiveSort = sort ?? DEFAULT_SORT
  const { data, isPending, isError, refetch, isFetching } = useMovements(
    {
      keyword: params.query,
      warehouseCodes:
        warehouseCodes.length > 0 ? warehouseCodes.join(',') : undefined,
      sku,
      movementTypes: types.length > 0 ? types.join(',') : undefined,
      from,
      to,
      sort: sort?.key as MovementSort | undefined,
      direction: sort ? (sort.direction === 'asc' ? 'ASC' : 'DESC') : undefined,
      // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
      page: params.page - 1,
      size: params.pageSize,
    },
    // 시작일이 종료일보다 늦으면 조회하지 않음 (365일 초과는 위에서 고치는 중)
    { enabled: !reversed && !tooLong },
  )
  const { data: warehouses = [] } = useWarehouses()

  // 주소의 쪽 번호가 마지막 쪽보다 크면 마지막 쪽으로 (주소를 고쳐 쓴 경우)
  const totalPages = data?.totalPages ?? 0
  const { page } = params
  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      update(
        { page: totalPages > 1 ? String(totalPages) : undefined },
        { replace: true },
      )
    }
  }, [totalPages, page, update])

  // 시작일을 바꿈: 365일을 넘으면 종료일을 당겨서 맞춤
  const changeFrom = (value: string) => {
    if (!isDate(value)) return
    if (value <= to && daysBetween(value, to) >= MAX_DAYS) {
      const nextTo = addDays(value, MAX_DAYS - 1)
      setPeriodNotice(
        `최대 365일까지 조회할 수 있어 종료일을 ${nextTo}로 맞췄습니다.`,
      )
      params.update({ from: value, to: nextTo })
      return
    }
    setPeriodNotice(undefined)
    params.update({ from: value, to: rawTo })
  }

  // 종료일을 바꿈: 365일을 넘으면 시작일을 당겨서 맞춤
  const changeTo = (value: string) => {
    if (!isDate(value)) return
    if (from <= value && daysBetween(from, value) >= MAX_DAYS) {
      const nextFrom = addDays(value, -(MAX_DAYS - 1))
      setPeriodNotice(
        `최대 365일까지 조회할 수 있어 시작일을 ${nextFrom}로 맞췄습니다.`,
      )
      params.update({ from: nextFrom, to: value })
      return
    }
    setPeriodNotice(undefined)
    // 기본 시작일(30일 전)을 쓰고 있었으면 바뀐 종료일 기준이 아니라 지금 보이는 날짜로 고정
    params.update({ from, to: value })
  }

  const changeSort = (next: TableSort) =>
    params.update({
      sort:
        next.key === DEFAULT_SORT.key &&
        next.direction === DEFAULT_SORT.direction
          ? undefined
          : `${next.key},${next.direction}`,
    })

  const resetFilters = () => {
    setPeriodNotice(undefined)
    params.reset(['warehouses', 'types', 'sku', 'from', 'to'])
  }

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['stocks'] })

  // 비활성 창고도 고를 수 있음 (과거 이력), 본사 창고 먼저
  const warehouseOptions = [...warehouses]
    .sort(
      (a, b) =>
        Number(a.type !== 'HQ') - Number(b.type !== 'HQ') ||
        a.code.localeCompare(b.code),
    )
    .map((warehouse) => ({
      value: warehouse.code,
      label: `${warehouse.name} (${warehouse.code})${warehouse.active ? '' : ', 비활성'}`,
    }))

  // 부품 필터 표시 이름 (목록에 같은 부품이 있으면 그 이름)
  const skuName = sku
    ? data?.content.find((movement) => movement.sku === sku)?.itemName
    : undefined
  const total = data?.totalElements ?? 0

  return (
    <>
      <PageHeader
        title="재고 이력"
        description={
          branch
            ? '우리 지점 창고의 입고, 출고, 조정 이력을 조회합니다.'
            : '전사 창고의 입고, 출고, 조정 이력을 조회합니다.'
        }
        actions={
          <Button
            icon="refresh"
            busy={isFetching && !isPending}
            onClick={refresh}
          >
            새로고침
          </Button>
        }
      />

      {/* 재고 조회의 "전체 이력 보기"로 들어온 경우 */}
      {sku && (
        <div className="flex items-center gap-2 self-start rounded-ctl border border-tintLine bg-tint py-1.5 pr-2 pl-3 text-body text-blueD">
          <Icon name="package" size={14} />
          <span>
            부품:{' '}
            <span className="font-medium">
              {skuName ? `${skuName} (${sku})` : sku}
            </span>
          </span>
          <button
            type="button"
            aria-label="부품 필터 해제"
            onClick={() => params.update({ sku: undefined })}
            className="flex size-5 items-center justify-center rounded-badge hover:bg-card"
          >
            <Icon name="x" size={14} strokeWidth={2} />
          </button>
        </div>
      )}

      <FilterBar
        search={{
          value: params.keyword,
          onChange: (value) => params.setKeyword(value.slice(0, MAX_KEYWORD)),
          placeholder: '부품명 또는 부품코드 검색',
        }}
        multiFilters={[
          ...(branch
            ? []
            : [
                {
                  key: 'warehouses',
                  label: '창고',
                  options: warehouseOptions,
                  values: warehouseCodes,
                  onChange: (values: string[]) =>
                    params.update({ warehouses: values.join(',') }),
                },
              ]),
          {
            key: 'types',
            label: '유형',
            options: MOVEMENT_TYPES.map((value) => ({
              value,
              label: MOVEMENT_TYPE_LABEL[value],
            })),
            values: types,
            onChange: (values: string[]) =>
              params.update({ types: values.join(',') }),
          },
        ]}
        onResetAll={resetFilters}
        right={
          <div className="flex items-center gap-1.5">
            <div className="w-40">
              <Input
                type="date"
                aria-label="시작일"
                value={from}
                max={to}
                invalid={reversed}
                onChange={(event) => changeFrom(event.target.value)}
              />
            </div>
            <span className="text-sub">~</span>
            <div className="w-40">
              <Input
                type="date"
                aria-label="종료일"
                value={to}
                min={from}
                invalid={reversed}
                onChange={(event) => changeTo(event.target.value)}
              />
            </div>
          </div>
        }
      />
      {reversed ? (
        <p className="-mt-2 self-end text-caption text-red-fg">
          시작일이 종료일보다 늦습니다. 기간을 다시 고르세요.
        </p>
      ) : (
        periodNotice && (
          <p className="-mt-2 self-end text-caption text-amber-fg">
            {periodNotice}
          </p>
        )
      )}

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
          title="재고 이력을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <Table
            columns={COLUMNS}
            rows={data?.content ?? []}
            rowKey={(movement) => movement.id}
            sort={effectiveSort}
            onSortChange={changeSort}
            loading={isPending}
            empty={
              <StateView
                icon="search"
                title="조건에 맞는 이력이 없습니다"
                description={`${from} ~ ${to} 기간의 이력입니다.`}
                actions={<Button onClick={resetFilters}>필터 초기화</Button>}
              />
            }
          />
          <div className="flex flex-col gap-1">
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
            <span className="text-caption text-ter">
              표시: {from} ~ {to}
            </span>
          </div>
        </div>
      )}
    </>
  )
}
