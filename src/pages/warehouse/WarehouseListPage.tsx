// WH-01 창고 관리 (창고 목록), 지점 역할은 같은 화면을 조회 전용으로 봄 (WH-01v)

import { useWarehouses } from '@/features/inventory/api/warehouses'
import { WAREHOUSE_TYPE_LABEL } from '@/features/inventory/model/labels'
import { canManageWarehouses } from '@/features/inventory/model/permissions'
import { WarehouseCreateModal } from '@/features/inventory/ui/WarehouseCreateModal'
import { WarehouseEditModal } from '@/features/inventory/ui/WarehouseEditModal'
import { WarehouseStatusModal } from '@/features/inventory/ui/WarehouseStatusModal'
import {
  type Warehouse,
  type WarehouseType,
} from '@/features/inventory/model/types'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { useState } from 'react'

type StatusTab = 'ALL' | 'ACTIVE' | 'INACTIVE'

const TYPE_OPTIONS = (['HQ', 'BRANCH'] as const).map((type) => ({
  value: type,
  label: WAREHOUSE_TYPE_LABEL[type],
}))

// 탭에 맞는 창고인지
function matchTab(warehouse: Warehouse, tab: StatusTab) {
  if (tab === 'ACTIVE') return warehouse.active
  if (tab === 'INACTIVE') return !warehouse.active
  return true
}

export function WarehouseListPage() {
  const role = useSessionStore((state) => state.user?.role)
  const canManage = canManageWarehouses(role)

  const [tab, setTab] = useState<StatusTab>('ALL')
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState<WarehouseType>()
  // 화면의 쪽 번호는 1부터
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [creating, setCreating] = useState(false)
  // 비활성화 또는 활성화할 창고 (없으면 모달 닫힘)
  const [statusTarget, setStatusTarget] = useState<Warehouse>()
  // 정보를 수정할 창고 (없으면 모달 닫힘)
  const [editTarget, setEditTarget] = useState<Warehouse>()

  const { data: warehouses = [], isPending, isError, refetch } = useWarehouses()

  // 백엔드가 전체 목록을 주므로 검색, 필터, 페이지 나누기는 여기서 함
  const search = keyword.trim().toLowerCase()
  const searched = warehouses
    .filter(
      (warehouse) =>
        (search === '' ||
          warehouse.code.toLowerCase().includes(search) ||
          warehouse.name.toLowerCase().includes(search)) &&
        (type === undefined || warehouse.type === type),
    )
    // 본사 창고 먼저, 같은 유형끼리는 코드 순
    .sort((a, b) =>
      a.type === b.type
        ? a.code.localeCompare(b.code)
        : a.type === 'HQ'
          ? -1
          : 1,
    )
  const filtered = searched.filter((warehouse) => matchTab(warehouse, tab))
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize)

  // 공급 창고를 코드 대신 이름으로 보여주려고 코드로 이름을 찾음
  const nameByCode = new Map(warehouses.map((w) => [w.code, w.name]))

  const columns: TableColumn<Warehouse>[] = [
    {
      key: 'code',
      header: '창고 코드',
      width: 130,
      render: (warehouse) => warehouse.code,
    },
    { key: 'name', header: '창고명', render: (warehouse) => warehouse.name },
    {
      key: 'type',
      header: '유형',
      width: 72,
      render: (warehouse) => WAREHOUSE_TYPE_LABEL[warehouse.type],
    },
    {
      key: 'address',
      header: '주소',
      render: (warehouse) => warehouse.address,
    },
    {
      key: 'supply',
      header: '공급 창고',
      width: 120,
      render: (warehouse) =>
        warehouse.supplyWarehouseCode === null ? (
          <span className="text-ter">-</span>
        ) : (
          (nameByCode.get(warehouse.supplyWarehouseCode) ??
          warehouse.supplyWarehouseCode)
        ),
    },
    {
      key: 'active',
      header: '상태',
      width: 72,
      render: (warehouse) =>
        warehouse.active ? (
          <Badge tone="green">활성</Badge>
        ) : (
          <Badge tone="gray">비활성</Badge>
        ),
    },
    // 권한 있는 역할만 관리 칸 보여줌
    ...(canManage
      ? [
          {
            key: 'manage',
            header: '관리',
            width: 140,
            render: (warehouse: Warehouse) => (
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="link"
                  onClick={() => setEditTarget(warehouse)}
                >
                  수정
                </Button>
                <Button
                  size="sm"
                  variant="link"
                  onClick={() => setStatusTarget(warehouse)}
                >
                  {warehouse.active ? '비활성화' : '활성화'}
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ]

  // 조건이 바뀌면 첫 쪽부터 다시 본다
  const changeTab = (value: StatusTab) => {
    setTab(value)
    setPage(1)
  }
  const changeKeyword = (value: string) => {
    setKeyword(value)
    setPage(1)
  }
  const changeType = (value?: WarehouseType) => {
    setType(value)
    setPage(1)
  }
  const resetFilters = () => {
    setKeyword('')
    setType(undefined)
    setPage(1)
  }

  return (
    <>
      <PageHeader
        title={canManage ? '창고 관리' : '창고'}
        description={
          canManage
            ? '본사 창고와 지점 창고를 관리합니다. 재고가 있는 창고는 비활성화할 수 없습니다.'
            : '창고 목록을 조회합니다. 등록, 수정은 본사 매니저가 합니다.'
        }
        actions={
          canManage && (
            <Button
              variant="primary"
              icon="plus"
              onClick={() => setCreating(true)}
            >
              창고 등록
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <SegmentedTabs
          items={[
            { value: 'ALL', label: '전체', count: searched.length },
            {
              value: 'ACTIVE',
              label: '활성',
              count: searched.filter((w) => w.active).length,
            },
            {
              value: 'INACTIVE',
              label: '비활성',
              count: searched.filter((w) => !w.active).length,
            },
          ]}
          value={tab}
          onChange={changeTab}
        />
        <FilterBar
          search={{
            value: keyword,
            onChange: changeKeyword,
            placeholder: '창고 코드 또는 이름 검색',
          }}
          filters={[
            {
              key: 'type',
              label: '유형',
              // 필터 버튼에는 표시 이름을 넘김 (HQ -> 본사)
              value: type && WAREHOUSE_TYPE_LABEL[type],
              options: TYPE_OPTIONS,
              onSelect: (value) => changeType(value as WarehouseType),
              onClear: () => changeType(undefined),
            },
          ]}
          onResetAll={resetFilters}
        />
      </div>

      {isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="창고 목록을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <>
          <Table
            columns={columns}
            rows={rows}
            rowKey={(warehouse) => warehouse.code}
            rowTone={(warehouse) => (warehouse.active ? undefined : 'dim')}
            loading={isPending}
            empty="조건에 맞는 창고가 없습니다."
          />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </>
      )}
      {creating && <WarehouseCreateModal onClose={() => setCreating(false)} />}
      {statusTarget && (
        <WarehouseStatusModal
          warehouse={statusTarget}
          onClose={() => setStatusTarget(undefined)}
        />
      )}
      {editTarget && (
        <WarehouseEditModal
          warehouse={editTarget}
          onClose={() => setEditTarget(undefined)}
        />
      )}
    </>
  )
}
