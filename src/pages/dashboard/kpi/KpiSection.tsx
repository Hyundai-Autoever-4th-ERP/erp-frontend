import { useNavigate } from 'react-router'
import { useDashboardStockKpi } from '@/features/inventory/api/stocks'
import { usePurchaseOrderSummary } from '@/features/procurement/api/purchaseOrders'
import { useSalesOrderSummary } from '@/features/sales/api/salesOrders'
import { Button } from '@/shared/ui/button/Button'
import { KpiCard } from '@/shared/ui/kpi-card/KpiCard'
import { Notice } from '@/shared/ui/notice/Notice'
import { salesPeriod } from '../dashboardQueries'
import { KPI_CARDS, type KpiData, type KpiDomain } from './kpiCards'

/**
 * 상단 KPI 카드 그리드 (재고 4, 구매 2, 발주 2)
 * - 도메인마다 따로 불러서 한 도메인이 실패해도 그 카드만 -, 나머지는 정상
 * - 0건도 숫자 0으로 보여 줌
 */
export function KpiSection() {
  const navigate = useNavigate()
  const { from, to } = salesPeriod()
  const stock = useDashboardStockKpi()
  const purchase = usePurchaseOrderSummary()
  const sales = useSalesOrderSummary(from, to)
  const data: KpiData = {
    stock: stock.data,
    purchase: purchase.data,
    sales: sales.data,
  }
  // 도메인별 실패 여부 (카드는 자기 도메인만 봄)
  const queries: Record<
    KpiDomain,
    { isError: boolean; refetch: () => Promise<unknown> }
  > = { stock, purchase, sales }
  const failed = Object.values(queries).filter((query) => query.isError)
  const allFailed = failed.length === Object.keys(queries).length

  return (
    <>
      {failed.length > 0 && (
        <Notice
          tone="danger"
          title={
            allFailed
              ? '현황을 불러오지 못했습니다'
              : '일부 현황을 불러오지 못했습니다'
          }
          action={
            <Button
              size="sm"
              onClick={() => failed.forEach((query) => void query.refetch())}
            >
              다시 시도
            </Button>
          }
        >
          {allFailed
            ? '모든 카드가 -로 보입니다. 잠시 후 다시 시도하세요.'
            : '불러오지 못한 카드만 -로 보이고, 나머지는 정상입니다.'}
        </Notice>
      )}
      <div className="grid grid-cols-4 gap-3">
        {KPI_CARDS.map((card) => {
          const error = queries[card.domain].isError
          return (
            <KpiCard
              key={card.key}
              label={card.label}
              value={error ? undefined : (card.value(data) ?? undefined)}
              sub={error ? '불러오지 못함' : card.sub(data)}
              tone={error ? undefined : card.tone?.(data)}
              onClick={() => navigate(card.to())}
            />
          )
        })}
      </div>
    </>
  )
}
