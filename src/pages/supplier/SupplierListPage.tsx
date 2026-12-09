// PO-04 공급사 관리

import { useVendorCounts, useVendors } from '@/features/procurement/api/vendors'
import { canManageVendors } from '@/features/procurement/model/permissions'
import type { VendorSummary } from '@/features/procurement/model/types'
import { VendorCreateModal } from '@/features/procurement/ui/VendorCreateModal'
import { VendorEditModal } from '@/features/procurement/ui/VendorEditModal'
import { VendorStatusModal } from '@/features/procurement/ui/VendorStatusModal'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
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
  { key: 'name', header: '공급사명', render: (vendor) => vendor.name },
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
  const [tab, setTab] = useState<StatusTab>('ALL')
  const [keyword, setKeyword] = useState('')
  // 화면의 쪽 번호는 1부터, API에 보낼 때 1 뺌
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  // 입력 멈추고 0.3초 뒤에 조회
  const debouncedKeyword = useDebouncedValue(keyword.trim()) || undefined

  const { data, isPending, isError, refetch, isFetching } = useVendors({
    keyword: debouncedKeyword,
    active: TAB_ACTIVE[tab],
    page: page - 1,
    size: pageSize,
  })
  const counts = useVendorCounts(debouncedKeyword)

  // 권한 있는 역할만 관리 칸을 붙임
  const columns: TableColumn<VendorSummary>[] = canManage
    ? [
        ...COLUMNS,
        {
          key: 'manage',
          header: '관리',
          width: 140,
          render: (vendor) => (
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                variant="link"
                onClick={() => setEditTarget(vendor)}
              >
                수정
              </Button>
              <Button
                size="sm"
                variant="link"
                onClick={() => setStatusTarget(vendor)}
              >
                {vendor.active ? '비활성화' : '활성화'}
              </Button>
            </div>
          ),
        },
      ]
    : COLUMNS

  // 조건이 바뀌면 첫 쪽부터 다시 본다
  const changeTab = (value: StatusTab) => {
    setTab(value)
    setPage(1)
  }
  const changeKeyword = (value: string) => {
    setKeyword(value)
    setPage(1)
  }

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
            value: keyword,
            onChange: changeKeyword,
            placeholder: '공급사 코드 또는 이름 검색',
          }}
          onResetAll={() => changeKeyword('')}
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
            page={page}
            pageSize={pageSize}
            total={data?.totalElements ?? 0}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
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
