// PO-04 공급사 관리

import { useVendorCounts, useVendors } from '@/features/procurement/api/vendors'
import { canManageVendors } from '@/features/procurement/model/permissions'
import type { VendorSummary } from '@/features/procurement/model/types'
import { VendorCreateModal } from '@/features/procurement/ui/VendorCreateModal'
import { VendorEditModal } from '@/features/procurement/ui/VendorEditModal'
import { VendorStatusModal } from '@/features/procurement/ui/VendorStatusModal'
import { oneOf, useListParams } from '@/shared/lib/useListParams'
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
import { useState } from 'react'

const STATUS_TABS = ['ALL', 'ACTIVE', 'INACTIVE'] as const
type StatusTab = (typeof STATUS_TABS)[number]

// 탭 값을 조회 조건 active로 바꾼다 (전체는 조건 X)
const TAB_ACTIVE: Record<StatusTab, boolean | undefined> = {
  ALL: undefined,
  ACTIVE: true,
  INACTIVE: false,
}

// 공급사 목록 열의 설계도 / 제목, 각 칸에 들어갈 내용들을 정리해둔 부분
const COLUMNS: TableColumn<VendorSummary>[] = [
  {
    key: 'code',
    header: '공급사 코드',
    width: 120,
    render: (vendor) => vendor.code,
  },
  {
    key: 'name',
    header: '공급사명',
    width: 200,
    render: (vendor) => vendor.name,
  },
  {
    key: 'contactPerson',
    header: '담당자',
    width: 100,
    render: (vendor) => vendor.contactPerson || '-',
  },
  {
    key: 'phone',
    header: '연락처',
    width: 130,
    render: (vendor) => vendor.phone || '-',
  },
  {
    key: 'address',
    header: '주소',
    width: 260,
    // 긴 주소는 한 줄로 자르고 마우스를 올리면 전체
    // (w-0 min-w-full: 주소 길이가 열을 넓히지 않고 정해진 칸 폭에서 잘리게)
    render: (vendor) =>
      vendor.address ? (
        <span className="block w-0 min-w-full truncate" title={vendor.address}>
          {vendor.address}
        </span>
      ) : (
        '-'
      ),
  },
  {
    key: 'active',
    header: '상태',
    width: 96,
    render: (vendor) =>
      vendor.active ? (
        <Badge tone="green">활성</Badge>
      ) : (
        <Badge tone="gray">비활성</Badge>
      ),
  },
]

export function SupplierListPage() {
  const role = useSessionStore((state) => state.user?.role)
  const canManage = canManageVendors(role)
  const [creating, setCreating] = useState(false)
  // 정보를 수정할 공급사 (없으면 모달 닫힘)
  const [editTarget, setEditTarget] = useState<VendorSummary>()
  // 비활성화 또는 활성화할 공급사 (없으면 모달 닫힘)
  const [statusTarget, setStatusTarget] = useState<VendorSummary>()
  // 검색 조건은 주소에 둠 (뒤로 가기, 새로고침해도 유지)
  const params = useListParams()
  const tab = oneOf(params.get('status'), STATUS_TABS) ?? 'ALL'

  const { data, isPending, isError, refetch, isFetching } = useVendors({
    keyword: params.query,
    active: TAB_ACTIVE[tab],
    // 화면의 쪽 번호는 1부터, API에 보낼 때 1 뺌
    page: params.page - 1,
    size: params.pageSize,
  })
  const counts = useVendorCounts(params.query)

  // 권한 있는 역할만 관리 메뉴를 붙임 (다른 목록과 같은 점 세 개 메뉴)
  // 활성 공급사: 수정, 비활성화 (빨간 글자, 구분선 아래) / 비활성 공급사: 수정, 활성화
  const columns: TableColumn<VendorSummary>[] = canManage
    ? [
        ...COLUMNS,
        {
          key: 'manage',
          header: '',
          width: 56,
          render: (vendor) => (
            <DropdownMenu
              align="end"
              width={160}
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  aria-label={`${vendor.name} 관리`}
                  className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
                >
                  <Icon name="more" size={16} />
                </button>
              )}
              items={[
                {
                  key: 'edit',
                  label: '수정',
                  onSelect: () => setEditTarget(vendor),
                },
                'divider',
                vendor.active
                  ? {
                      key: 'deactivate',
                      label: '비활성화',
                      tone: 'danger',
                      onSelect: () => setStatusTarget(vendor),
                    }
                  : {
                      key: 'activate',
                      label: '활성화',
                      onSelect: () => setStatusTarget(vendor),
                    },
              ]}
            />
          ),
        },
      ]
    : COLUMNS

  // 조건이 바뀌면 첫 쪽부터 다시 봄 (기본값인 전체 탭은 주소에서 뺌)
  const changeTab = (value: StatusTab) =>
    params.update({ status: value === 'ALL' ? undefined : value })

  return (
    <>
      <PageHeader
        title="공급사"
        description="구매주문을 보낼 공급사를 관리합니다. 비활성 공급사는 새 구매주문에서 고를 수 없습니다."
        actions={
          <>
            <Button
              icon="refresh"
              busy={isFetching && !isPending}
              onClick={() => refetch()}
            >
              새로고침
            </Button>
            {canManage && (
              <Button
                variant="primary"
                icon="plus"
                onClick={() => setCreating(true)}
              >
                공급사 등록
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
            placeholder: '공급사 코드 또는 이름 검색',
          }}
          onResetAll={() => params.reset([])}
        />
      </div>

      {isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="공급사 목록을 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요."
          actions={<Button onClick={() => refetch()}>다시 시도</Button>}
        />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.content ?? []}
            rowKey={(vendor) => vendor.code}
            rowTone={(vendor) => (vendor.active ? undefined : 'dim')}
            loading={isPending}
            empty="조건에 맞는 공급사가 없습니다."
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
      {creating && <VendorCreateModal onClose={() => setCreating(false)} />}
      {editTarget && (
        <VendorEditModal
          vendor={editTarget}
          onClose={() => setEditTarget(undefined)}
        />
      )}
      {statusTarget && (
        <VendorStatusModal
          vendor={statusTarget}
          onClose={() => setStatusTarget(undefined)}
        />
      )}
    </>
  )
}
