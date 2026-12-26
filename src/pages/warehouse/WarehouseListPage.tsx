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
import { DropdownMenu } from '@/shared/ui/dropdown-menu/DropdownMenu'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { Icon } from '@/shared/ui/icon/Icon'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Pagination } from '@/shared/ui/pagination/Pagination'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
import { useState } from 'react'

const STATUS_TABS = ['ALL', 'ACTIVE', 'INACTIVE'] as const
type StatusTab = (typeof STATUS_TABS)[number]
const WAREHOUSE_TYPES = ['HQ', 'BRANCH'] as const

const TYPE_OPTIONS = WAREHOUSE_TYPES.map((type) => ({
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

  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침해도 유지)
  const params = useListParams()
  const tab = oneOf(params.get('status'), STATUS_TABS) ?? 'ALL'
  const type = oneOf(params.get('type'), WAREHOUSE_TYPES)
  // 화면의 쪽 번호는 1부터
  const { page, pageSize } = params
  const [creating, setCreating] = useState(false)
  // 비활성화 또는 활성화할 창고 (없으면 모달 닫힘)
  const [statusTarget, setStatusTarget] = useState<Warehouse>()
  // 정보를 수정할 창고 (없으면 모달 닫힘)
  const [editTarget, setEditTarget] = useState<Warehouse>()

  const { data: warehouses = [], isPending, isError, refetch } = useWarehouses()

  // 백엔드가 전체 목록을 주므로 검색, 필터, 페이지 나누기는 여기서 함
  const search = (params.query ?? '').toLowerCase()
  // 목록은 이미 본사 창고 먼저, 같은 유형끼리는 코드 순
  const searched = warehouses.filter(
    (warehouse) =>
      (search === '' ||
        warehouse.code.toLowerCase().includes(search) ||
        warehouse.name.toLowerCase().includes(search)) &&
      (type === undefined || warehouse.type === type),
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
    // 권한 있는 역할만 관리 메뉴를 붙임 (다른 목록과 같은 점 세 개 메뉴)
    // 활성 창고: 수정, 비활성화 (빨간 글자, 구분선 아래) / 비활성 창고: 수정, 활성화
    ...(canManage
      ? [
          {
            key: 'manage',
            header: '',
            width: 56,
            render: (warehouse: Warehouse) => (
              <DropdownMenu
                align="end"
                width={160}
                trigger={(props) => (
                  <button
                    type="button"
                    {...props}
                    aria-label={`${warehouse.name} 관리`}
                    className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
                  >
                    <Icon name="more" size={16} />
                  </button>
                )}
                items={[
                  {
                    key: 'edit',
                    label: '수정',
                    onSelect: () => setEditTarget(warehouse),
                  },
                  'divider',
                  warehouse.active
                    ? {
                        key: 'deactivate',
                        label: '비활성화',
                        tone: 'danger',
                        onSelect: () => setStatusTarget(warehouse),
                      }
                    : {
                        key: 'activate',
                        label: '활성화',
                        onSelect: () => setStatusTarget(warehouse),
                      },
                ]}
              />
            ),
          },
        ]
      : []),
  ]

  // 조건이 바뀌면 첫 쪽부터 다시 봄 (기본값인 전체 탭은 주소에서 뺌)
  const changeTab = (value: StatusTab) =>
    params.update({ status: value === 'ALL' ? undefined : value })
  const changeType = (value?: WarehouseType) => params.update({ type: value })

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
            value: params.keyword,
            onChange: params.setKeyword,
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
          onResetAll={() => params.reset(['type'])}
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
            loading={isPending}
            onPageChange={params.setPage}
            onPageSizeChange={params.setPageSize}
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
