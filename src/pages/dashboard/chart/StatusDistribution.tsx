import { useNavigate } from 'react-router'
import { usePurchaseOrders } from '@/features/procurement/api/purchaseOrders'
import { PO_STATUS } from '@/features/procurement/model/purchaseOrder'
import type { PurchaseOrderStatus } from '@/features/procurement/model/types'
import { useSalesOrders } from '@/features/sales/api/salesOrders'
import { SO_STATUS } from '@/features/sales/model/labels'
import type { SalesOrderStatus } from '@/features/sales/model/types'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { Notice } from '@/shared/ui/notice/Notice'
import { salesListParams } from '../dashboardQueries'

type Bar = {
  key: string
  label: string
  value: number
  to: string
}

/**
 * 가로 막대 목록 (막대를 누르면 그 상태의 목록)
 * - 막대는 모두 파랑: 상태는 왼쪽 이름으로 읽고 막대는 건수만 보여 줌 (빨강은 KPI 경고에만 남김)
 */
function Bars({ bars }: { bars: Bar[] }) {
  const navigate = useNavigate()
  const total = bars.reduce((sum, bar) => sum + bar.value, 0)
  if (total === 0) {
    return (
      <p className="py-8 text-center text-body text-sub">건수가 없습니다.</p>
    )
  }
  const max = Math.max(...bars.map((bar) => bar.value))
  return (
    <ul className="flex flex-col gap-1">
      {bars.map((bar) => (
        <li key={bar.key}>
          <button
            type="button"
            onClick={() => navigate(bar.to)}
            className="grid w-full grid-cols-[88px_minmax(0,1fr)_56px] items-center gap-3 rounded-badge px-1 py-1 text-left hover:bg-hover"
          >
            <span className="text-caption text-sub">{bar.label}</span>
            <span className="h-2 rounded-full bg-fog">
              <span
                className="block h-full rounded-full bg-blue"
                style={{ width: `${max === 0 ? 0 : (bar.value / max) * 100}%` }}
              />
            </span>
            <span className="text-right text-caption text-ink tabular-nums">
              {formatNumber(bar.value)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <Notice
      tone="danger"
      action={
        <Button size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      }
    >
      상태별 건수를 불러오지 못했습니다.
    </Notice>
  )
}

const Loading = () => (
  <p className="py-8 text-center text-body text-sub">불러오는 중입니다.</p>
)

// 상태 분포에 보일 순서 (작성 중은 본사에 안 보여서 뺌)
const SALES_STATUSES: SalesOrderStatus[] = [
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'SHIPPED',
  'RECEIVED',
  'REJECTED',
  'CANCELLED',
]
const PURCHASE_STATUSES: PurchaseOrderStatus[] = [
  'DRAFT',
  'CONFIRMED',
  'RECEIVING',
  'RECEIVED',
  'CANCELLED',
]

/**
 * 발주 요청, 구매주문 상태 분포 (안내북 DA-01 차트 영역, 선택)
 * - 목록 응답의 상태별 건수를 씀 (할 일의 승인 대기 목록과 같은 조회라 한 번만 불러옴)
 */
export function StatusDistribution() {
  const sales = useSalesOrders(salesListParams('REQUESTED'))
  const purchase = usePurchaseOrders({ page: 0, size: 20 })

  const salesCounts = sales.data?.statusCounts
  const salesBars: Bar[] = salesCounts
    ? SALES_STATUSES.map((status) => ({
        key: status,
        label: SO_STATUS[status].label,
        value: salesCounts[status.toLowerCase() as keyof typeof salesCounts],
        to: `/sales-orders?status=${status}`,
      }))
    : []
  const purchaseCounts = purchase.data?.statusCounts
  const purchaseBars: Bar[] = purchaseCounts
    ? PURCHASE_STATUSES.map((status) => ({
        key: status,
        label: PO_STATUS[status].label,
        value:
          purchaseCounts[status.toLowerCase() as keyof typeof purchaseCounts],
        to: `/purchase-orders?status=${status}`,
      }))
    : []

  return (
    <div className="grid grid-cols-2 gap-4">
      <Card title="발주 요청 상태" right="최근 90일 요청">
        {sales.isError ? (
          <Failed onRetry={() => void sales.refetch()} />
        ) : sales.isPending ? (
          <Loading />
        ) : (
          <Bars bars={salesBars} />
        )}
      </Card>
      <Card title="구매주문 상태" right="전체 기간">
        {purchase.isError ? (
          <Failed onRetry={() => void purchase.refetch()} />
        ) : purchase.isPending ? (
          <Loading />
        ) : (
          <Bars bars={purchaseBars} />
        )}
      </Card>
    </div>
  )
}
