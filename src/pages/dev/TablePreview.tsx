import { useState } from 'react'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import {
  Table,
  type TableColumn,
  type TableSort,
} from '@/shared/ui/table/Table'
import {
  CellActions,
  CellLink,
  CellNumber,
  CellTwo,
} from '@/shared/ui/table/cells'

type StockRow = {
  sku: string
  name: string
  current: number
  reserved: number
  safety: number
}

const STOCK_ROWS: StockRow[] = [
  {
    sku: 'BP-FR-001',
    name: '브레이크 패드 (전륜)',
    current: 24,
    reserved: 10,
    safety: 30,
  },
  { sku: 'OF-001', name: '오일 필터', current: 0, reserved: 0, safety: 40 },
  { sku: 'CF-001', name: '캐빈 필터', current: 18, reserved: 2, safety: 25 },
  {
    sku: 'EO-5W30',
    name: '엔진오일 5W-30 1L',
    current: 120,
    reserved: 30,
    safety: 60,
  },
  {
    sku: 'WB-001',
    name: '와이퍼 블레이드 (구형)',
    current: 5,
    reserved: 0,
    safety: 0,
  },
]

const available = (row: StockRow) => row.current - row.reserved

const COLUMNS: TableColumn<StockRow>[] = [
  {
    key: 'sku',
    header: 'SKU',
    width: 110,
    sortable: true,
    render: (row) => <CellLink to={`/items/${row.sku}`}>{row.sku}</CellLink>,
  },
  { key: 'name', header: '부품명', render: (row) => row.name },
  {
    key: 'current',
    header: '현재고',
    width: 72,
    align: 'right',
    render: (row) => row.current,
    footer: 167,
  },
  {
    key: 'available',
    header: '가용',
    width: 64,
    align: 'right',
    sortable: true,
    render: available,
    footer: 125,
  },
  {
    key: 'safety',
    header: '안전재고',
    width: 80,
    align: 'right',
    render: (row) => row.safety,
  },
  {
    key: 'short',
    header: '부족',
    width: 64,
    align: 'right',
    render: (row) => {
      const short = row.safety - available(row)
      return short > 0 ? <CellNumber value={-short} tone="red" /> : '-'
    },
  },
  {
    key: 'status',
    header: '상태',
    width: 120,
    render: (row) =>
      row.current === 0 ? (
        <Badge tone="red">재고 없음</Badge>
      ) : available(row) < row.safety ? (
        <Badge tone="amber">안전재고 미만</Badge>
      ) : (
        <Badge tone="green">정상</Badge>
      ),
  },
  {
    key: 'incoming',
    header: '입고 예정',
    width: 170,
    render: (row) =>
      row.current === 0 ? (
        <CellTwo
          main={<CellLink to="/purchase-orders/89">PO-2026-0089</CellLink>}
          sub="11-28"
        />
      ) : (
        '-'
      ),
  },
  {
    key: 'actions',
    header: '관리',
    width: 90,
    render: () => (
      <CellActions>
        <Button size="sm">조정</Button>
      </CellActions>
    ),
  },
]

// 미리보기용 표 예시. 정렬과 선택은 실제 화면처럼 상태로 들고 있는다
export function TablePreview() {
  const [sort, setSort] = useState<TableSort>({
    key: 'available',
    direction: 'asc',
  })
  const [selectedSku, setSelectedSku] = useState('BP-FR-001')
  const [mode, setMode] = useState<'data' | 'loading' | 'empty'>('data')

  return (
    <>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => setMode('data')}>
          데이터
        </Button>
        <Button size="sm" onClick={() => setMode('loading')}>
          로딩
        </Button>
        <Button size="sm" onClick={() => setMode('empty')}>
          빈 결과
        </Button>
      </div>
      <p className="text-caption text-sub">
        정렬: {sort.key} {sort.direction}, 선택: {selectedSku}
      </p>
      <Table
        columns={COLUMNS}
        rows={mode === 'empty' ? [] : STOCK_ROWS}
        loading={mode === 'loading'}
        rowKey={(row) => row.sku}
        sort={sort}
        onSortChange={setSort}
        onRowClick={(row) => setSelectedSku(row.sku)}
        rowTone={(row) =>
          row.sku === selectedSku
            ? 'selected'
            : row.safety === 0
              ? 'dim'
              : row.current === 0
                ? 'warn'
                : undefined
        }
      />
    </>
  )
}
