import { useNavigate } from 'react-router'
import { useDashboardStockKpi } from '@/features/inventory/api/stocks'
import { usePurchaseOrderSummary } from '@/features/procurement/api/purchaseOrders'
import { useSalesOrderSummary } from '@/features/sales/api/salesOrders'
import { Button } from '@/shared/ui/button/Button'
import { KpiCard } from '@/shared/ui/kpi-card/KpiCard'
import { Notice } from '@/shared/ui/notice/Notice'
import { salesPeriod } from '../dashboardQueries'
import {
  KPI_CARDS,
  KPI_GROUP_TITLE,
  type KpiData,
  type KpiDomain,
  type KpiGroup,
} from './kpiCards'

const GROUPS: KpiGroup[] = ['stock', 'order']

/**
 * 상단 KPI 카드 그리드 (재고 현황 4, 구매와 발주 4, 줄마다 제목)
 * - 도메인마다 따로 불러서 한 도메인이 실패해도 그 카드만 -, 나머지는 정상
 * - 0건도 숫자 0으로 보여 줌, 빨강은 문제가 있을 때만 (0이면 기본색)
 * - 모든 카드가 다른 화면으로 이동해서 오른쪽 위에 화살표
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
      {GROUPS.map((group) => (
        <section key={group} className="flex flex-col gap-2">
          <h2 className="text-body-strong text-ink">
            {KPI_GROUP_TITLE[group]}
          </h2>
          <div className="grid grid-cols-4 gap-3">
            {KPI_CARDS.filter((card) => card.group === group).map((card) => {
              const error = queries[card.domain].isError
              const tone = error ? undefined : card.tone?.(data)
              return (
                <KpiCard
                  key={card.key}
                  label={card.label}
                  value={error ? undefined : (card.value(data) ?? undefined)}
                  unit={card.unit(data)}
                  valueTone={error ? undefined : card.valueTone?.(data)}
                  sub={error ? '불러오지 못함' : card.sub(data)}
                  tone={tone}
                  // 주의 문구 (지연 등)는 경고 표시를 붙여 색만으로 알리지 않음
                  subIcon={tone === 'red' ? 'alert' : undefined}
                  arrow
                  onClick={() => navigate(card.to())}
                />
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
