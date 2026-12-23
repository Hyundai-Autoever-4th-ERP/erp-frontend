// IM-01 부품 마스터 (부품 목록)

import { ITEM_CATEGORIES } from '@/features/item/model/categories'
import { formatNumber } from '@/shared/lib/format'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import type { Item } from '@/features/item/model/types'
import { Badge } from '@/shared/ui/badge/Badge'
import { useState, type SyntheticEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { useItemCounts, useItems } from '@/features/item/api/items'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'
import { Button } from '@/shared/ui/button/Button'
import { DropdownMenu } from '@/shared/ui/dropdown-menu/DropdownMenu'
import { Icon } from '@/shared/ui/icon/Icon'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import { useSessionStore } from '@/shared/session/sessionStore'
import { canManageItems } from '@/features/item/model/permissions'
import { ItemCreateModal } from '@/features/item/ui/ItemCreateModal'
import { ItemStatusModal } from '@/features/item/ui/ItemStatusModal'

// 행 안의 메뉴를 눌렀을 때 행 클릭(상세로 이동)까지 같이 일어나지 않게 막음
const stop = (event: SyntheticEvent) => event.stopPropagation()

const STATUS_TABS = ['ALL', 'ACTIVE', 'INACTIVE'] as const
type StatusTab = (typeof STATUS_TABS)[number]

// 탭 값을 조회 조건 active로 바꾼다 (전체는 조건 X)
const TAB_ACTIVE: Record<StatusTab, boolean | undefined> = {
  ALL: undefined,
  ACTIVE: true,
  INACTIVE: false,
}

const CATEGORY_OPTIONS = ITEM_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}))

const COLUMNS: TableColumn<Item>[] = [
  { key: 'sku', header: 'SKU', width: 160, render: (item) => item.sku },
  { key: 'name', header: '부품명', width: 240, render: (item) => item.name },
  {
    key: 'category',
    header: '분류',
    width: 100,
    render: (item) => item.category,
  },
  { key: 'unit', header: '단위', width: 56, render: (item) => item.unit },
  {
    key: 'safetyStock',
    header: '안전재고 (기본)',
    width: 116,
    align: 'right',
    render: (item) => formatNumber(item.safetyStock),
  },
  {
    key: 'unitPrice',
    header: '현재 단가 (원)',
    width: 116,
    align: 'right',
    render: (item) => formatNumber(item.unitPrice),
  },
  {
    key: 'active',
    header: '상태',
    width: 72,
    render: (item) =>
      item.active ? (
        <Badge tone="green">활성</Badge>
      ) : (
        <Badge tone="gray">비활성</Badge>
      ),
  },
]

export function ItemListPage() {
  const role = useSessionStore((state) => state.user?.role)
  const navigate = useNavigate()
  const location = useLocation()
  const [creating, setCreating] = useState(false)
  // 비활성화 또는 비활성 해제할 부품 (없으면 모달 닫힘)
  const [statusTarget, setStatusTarget] = useState<Item>()
  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침해도 유지)
  const params = useListParams()
  const tab = oneOf(params.get('status'), STATUS_TABS) ?? 'ALL'
  const category = oneOf(params.get('category'), ITEM_CATEGORIES)

  const { data, isPending, isError, refetch, isFetching } = useItems({
    q: params.query,
    category,
    active: TAB_ACTIVE[tab],
    // 화면의 쪽 번호는 1부터, API에 보낼 때 1을 뺌
    page: params.page - 1,
    size: params.pageSize,
  })
  // 탭 건수는 같은 검색어와 분류 기준 (공급사, 창고 탭과 같은 방식)
  const counts = useItemCounts(params.query, category)

  // 상세로 이동 (수정 메뉴로 가면 상세가 수정 모드로 열림)
  const openDetail = (item: Item, edit = false) =>
    navigate(`/items/${encodeURIComponent(item.sku)}`, {
      state: { listSearch: location.search, edit },
    })

  // 권한 있는 역할만 관리 메뉴를 붙임 (지점은 조회 전용이라 메뉴 X)
  // 활성 부품: 상세, 수정, 비활성 (빨간 글자, 구분선 아래) / 비활성 부품: 상세, 비활성 해제
  const columns: TableColumn<Item>[] = canManageItems(role)
    ? [
        ...COLUMNS,
        {
          key: 'manage',
          header: '',
          width: 56,
          render: (item) => (
            <div onClick={stop} onKeyDown={stop}>
              <DropdownMenu
                align="end"
                width={160}
                trigger={(props) => (
                  <button
                    type="button"
                    {...props}
                    aria-label={`${item.name} 관리`}
                    className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
                  >
                    <Icon name="more" size={16} />
                  </button>
                )}
                items={[
                  {
                    key: 'detail',
                    label: '상세',
                    onSelect: () => openDetail(item),
                  },
                  ...(item.active
                    ? [
                        {
                          key: 'edit',
                          label: '수정',
                          onSelect: () => openDetail(item, true),
                        },
                        'divider' as const,
                        {
                          key: 'deactivate',
                          label: '비활성화',
                          tone: 'danger' as const,
                          onSelect: () => setStatusTarget(item),
                        },
                      ]
                    : [
                        {
                          key: 'activate',
                          label: '비활성 해제',
                          onSelect: () => setStatusTarget(item),
                        },
                      ]),
                ]}
              />
            </div>
          ),
        },
      ]
    : COLUMNS

  // 조건이 바뀌면 첫 쪽부터 다시 봄 (기본값인 전체 탭은 주소에서 뺌)
  const changeTab = (value: StatusTab) =>
    params.update({ status: value === 'ALL' ? undefined : value })
  const changeCategory = (value?: string) => params.update({ category: value })

  return (
    <>
      <PageHeader
        title="부품 마스터"
        description="SKU 기준으로 부품을 관리합니다. 삭제 대신 비활성화합니다. 안전재고 (기본)은 창고별 값이 없을 때 쓰는 기준입니다."
        actions={
          <>
            <Button
              icon="refresh"
              busy={isFetching && !isPending}
              onClick={() => refetch()}
            >
              새로고침
            </Button>
            {canManageItems(role) && (
              <Button
                variant="primary"
                icon="plus"
                onClick={() => setCreating(true)}
              >
                부품 등록
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <SegmentedTabs
          items={[
            { value: 'ALL', label: '전체', count: counts.all },
            { value: 'ACTIVE', label: '활성', count: counts.active },
            { value: 'INACTIVE', label: '비활성', count: counts.inactive },
          ]}
          value={tab}
          onChange={changeTab}
        />
        <FilterBar
          search={{
            value: params.keyword,
            onChange: params.setKeyword,
            placeholder: 'SKU 또는 부품명 검색',
          }}
          filters={[
            {
              key: 'category',
              label: '분류',
              value: category,
              options: CATEGORY_OPTIONS,
              onSelect: changeCategory,
              onClear: () => changeCategory(undefined),
            },
          ]}
          onResetAll={() => params.reset(['category'])}
        />
      </div>

      {isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="부품 목록을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.content ?? []}
            rowKey={(item) => item.sku}
            rowTone={(item) => (item.active ? undefined : 'dim')}
            onRowClick={(item) => openDetail(item)}
            loading={isPending}
            empty="조건에 맞는 부품이 없습니다."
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
      {creating && <ItemCreateModal onClose={() => setCreating(false)} />}
      {statusTarget && (
        <ItemStatusModal
          item={statusTarget}
          onClose={() => setStatusTarget(undefined)}
        />
      )}
    </>
  )
}
