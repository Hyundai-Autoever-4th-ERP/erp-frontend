import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { useItemStock } from '../api/stocks'

/**
 * 품목 줄마다 고른 창고의 현재고, 안전재고 (재고 조회 API)
 * - 발주 요청 작성 (내 지점 창고), 구매주문 작성 (입고 창고)에서 함께 씀
 * - 이 창고에 재고가 없던 부품이면 0, 안전재고 0은 미설정
 * - 창고를 아직 고르지 않았으면 -
 */
type WarehouseStock =
  | { state: 'none' }
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'ready'; current: number; safety: number }

type StockCellProps = {
  sku: string
  unit: string
  /** 비어 있으면 창고를 아직 고르지 않은 것 */
  warehouseCode: string
}

function useWarehouseStock(sku: string, warehouseCode: string): WarehouseStock {
  const { data, error, isPending } = useItemStock(sku)
  const notFound = error instanceof ApiError && error.status === 404
  const stock = data?.warehouses.find(
    (warehouse) => warehouse.warehouseCode === warehouseCode,
  )
  if (!warehouseCode) return { state: 'none' }
  if (isPending) return { state: 'loading' }
  if (error && !notFound) return { state: 'failed' }
  return {
    state: 'ready',
    current: stock?.currentStock ?? 0,
    safety: stock?.safetyStock ?? 0,
  }
}

export function CurrentStockCell({ sku, unit, warehouseCode }: StockCellProps) {
  const stock = useWarehouseStock(sku, warehouseCode)
  if (stock.state === 'none' || stock.state === 'loading') {
    return <span className="text-ter">-</span>
  }
  if (stock.state === 'failed') {
    return <span className="text-caption text-ter">불러오지 못함</span>
  }
  const short = stock.safety > 0 && stock.current < stock.safety
  return (
    <div className="flex flex-col items-end">
      <span className={short ? 'font-medium text-red-fg' : undefined}>
        {formatNumber(stock.current)} {unit}
      </span>
      {/* 안전재고보다 적으면 회복에 필요한 수량을 회색으로 안내 */}
      {short && (
        <span className="text-right text-caption break-keep text-sub">
          안전재고보다 {formatNumber(stock.safety - stock.current)} {unit} 부족
        </span>
      )}
    </div>
  )
}

export function SafetyStockCell({ sku, unit, warehouseCode }: StockCellProps) {
  const stock = useWarehouseStock(sku, warehouseCode)
  if (stock.state !== 'ready' || stock.safety === 0) {
    return <span className="text-ter">-</span>
  }
  return (
    <span>
      {formatNumber(stock.safety)} {unit}
    </span>
  )
}
