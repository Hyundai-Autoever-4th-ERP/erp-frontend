// IM-01 부품 마스터 (부품 목록)

import { ITEM_CATEGORIES } from '@/features/item/model/categories'
import { formatNumber } from '@/shared/lib/format'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import type { Item } from '@/features/item/model/types'
import { Badge } from '@/shared/ui/badge/Badge'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { useItems } from '@/features/item/api/items'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { StateView } from '@/shared/ui/state-view/StateView'
import { useSessionStore } from '@/shared/session/sessionStore'
import { canManageItems } from '@/features/item/model/permissions'
import { ItemCreateModal } from '@/features/item/ui/ItemCreateModal'
import { ItemDeactivateModal } from '@/features/item/ui/ItemDeactivateModal'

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
  { key: 'name', header: '부품명', render: (item) => item.name },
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
  const [deactivating, setDeactivating] = useState<Item>()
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

  // 권한 있는 역할만 관리 열을 붙임, 이미 비활성인 부품은 버튼 X
  const columns: TableColumn<Item>[] = canManageItems(role)
    ? [
        ...COLUMNS,
        {
          key: 'manage',
          header: '관리',
          width: 88,
          render: (item) =>
            item.active && (
              <Button
                size="sm"
                variant="link"
                onClick={(event) => {
                  // 행을 눌러 상세로 가는 것까지 같이 일어나지 않게
                  event.stopPropagation()
                  setDeactivating(item)
                }}
              >
                비활성화
              </Button>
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
            { value: 'ALL', label: '전체' },
            { value: 'ACTIVE', label: '활성' },
            { value: 'INACTIVE', label: '비활성' },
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
            onRowClick={(item) =>
              navigate(`/items/${encodeURIComponent(item.sku)}`, {
                state: { listSearch: location.search },
              })
            }
            loading={isPending}
            empty="조건에 맞는 부품이 없습니다."
          />
          <Pagination
            page={params.page}
            pageSize={params.pageSize}
            total={data?.totalElements ?? 0}
            onPageChange={params.setPage}
            onPageSizeChange={params.setPageSize}
          />
        </>
      )}
      {creating && <ItemCreateModal onClose={() => setCreating(false)} />}
      {deactivating && (
        <ItemDeactivateModal
          item={deactivating}
          onClose={() => setDeactivating(undefined)}
        />
      )}
    </>
  )
}
