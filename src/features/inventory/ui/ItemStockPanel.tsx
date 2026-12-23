import type { ReactNode } from 'react'
import { ApiError } from '@/shared/api/client'
import { toDateTime } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { Icon } from '@/shared/ui/icon/Icon'
import { useItemStock } from '../api/stocks'
import {
  MOVEMENT_TYPE_LABEL,
  MOVEMENT_TYPE_TONE,
  performerLabel,
  STOCK_STATUS,
} from '../model/labels'
import type { ItemStock } from '../model/types'

type ItemStockPanelProps = {
  /** 고른 부품, 없으면 빈 안내 */
  sku?: string
  onClose: () => void
  /** 아래 버튼 자리 (전체 이력 보기 등은 화면이 정함) */
  actions?: ReactNode
  /** 있으면 아래에 재고 조정 버튼 (조정 권한이 있을 때만 넘김), 비활성 부품은 버튼이 꺼짐 */
  onAdjust?: (item: ItemStock) => void
}

// 패널 안 소제목
function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-label font-medium text-sub">{children}</h3>
}

/**
 * IV-01 재고 조회의 우측 부품 상세 패널
 * - 부품 정보, 창고별 재고 (조회 범위 안 창고만), 최근 이동 5건
 * - 다른 부품을 고르면 내용이 바뀌고 스크롤은 맨 위로 (화면이 key로 새로 그림)
 * - 화면이 높이를 제한하면 본문만 스크롤 (제목과 아래 버튼은 고정, 스크롤바가 카드 모서리에 걸리지 않게)
 */
export function ItemStockPanel({
  sku,
  onClose,
  actions,
  onAdjust,
}: ItemStockPanelProps) {
  const { data, isPending, error, refetch } = useItemStock(sku)

  if (!sku) {
    return (
      <aside className="flex h-full min-h-60 flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-card px-6 text-center">
        <Icon name="package" size={24} className="text-ter" />
        <p className="text-body text-sub">부품을 선택하면 상세가 표시됩니다.</p>
      </aside>
    )
  }

  const header = (title: ReactNode, badges?: ReactNode) => (
    <div className="flex shrink-0 items-start gap-2 border-b border-line px-5 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <h2 className="truncate text-title-focus text-ink">{title}</h2>
          {badges}
        </div>
        {/* 불러오기 전에는 제목이 SKU라서 아래 줄은 생략 */}
        {data && (
          <span className="text-caption text-sub">
            {sku}
            {data.category ? `, ${data.category}` : ''}
          </span>
        )}
      </div>
      <button
        type="button"
        aria-label="상세 닫기"
        onClick={onClose}
        className="flex size-7 shrink-0 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-ink"
      >
        <Icon name="x" size={16} />
      </button>
    </div>
  )

  if (isPending) {
    return (
      <aside className="flex flex-col rounded-card border border-line bg-card">
        {header(sku)}
        <p className="px-5 py-8 text-center text-body text-sub">
          불러오는 중입니다.
        </p>
      </aside>
    )
  }

  if (error || !data) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <aside className="flex flex-col rounded-card border border-line bg-card">
        {header(sku)}
        <div className="flex flex-col items-center gap-3 px-5 py-8 text-center">
          <p className="text-body text-sub">
            {notFound
              ? '조회할 수 있는 창고에 이 부품의 재고가 없습니다.'
              : '부품 상세를 불러오지 못했습니다.'}
          </p>
          {!notFound && (
            <Button size="sm" onClick={() => refetch()}>
              다시 시도
            </Button>
          )}
        </div>
      </aside>
    )
  }

  return (
    <aside className="flex min-h-0 flex-col rounded-card border border-line bg-card">
      {header(
        data.itemName ?? '이름 없는 부품',
        !data.active && <Badge tone="gray">비활성</Badge>,
      )}

      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-5 py-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-0.5 rounded-ctl bg-fog px-3 py-2.5">
            <span className="text-caption text-sub">현재고 합계</span>
            <span className="text-body-strong text-ink tabular-nums">
              {formatNumber(data.totalCurrentStock)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-ctl bg-fog px-3 py-2.5">
            <span className="text-caption text-sub">가용 재고 합계</span>
            <span className="text-body-strong text-ink tabular-nums">
              {formatNumber(data.totalAvailableStock)}
            </span>
          </div>
        </div>

        <section className="flex flex-col gap-2">
          <SectionTitle>창고별 재고</SectionTitle>
          <table className="w-full text-body">
            <thead>
              <tr className="border-b border-line text-label text-sub">
                <th className="py-1.5 text-left font-normal">창고</th>
                <th className="py-1.5 text-right font-normal">현재고</th>
                <th className="py-1.5 text-right font-normal">안전재고</th>
                <th className="py-1.5 pl-2 text-right font-normal">상태</th>
              </tr>
            </thead>
            <tbody>
              {data.warehouses.map((warehouse) => (
                <tr
                  key={warehouse.warehouseCode}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="py-2">
                    <div className="flex flex-col">
                      <span className="text-text">
                        {warehouse.warehouseName}
                      </span>
                      <span className="text-caption text-ter">
                        {warehouse.warehouseCode}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 text-right text-text tabular-nums">
                    {formatNumber(warehouse.currentStock)}
                  </td>
                  <td className="py-2 text-right text-text tabular-nums">
                    {warehouse.safetyStock > 0
                      ? formatNumber(warehouse.safetyStock)
                      : '-'}
                  </td>
                  <td className="py-2 pl-2 text-right">
                    <Badge tone={STOCK_STATUS[warehouse.status].tone}>
                      {STOCK_STATUS[warehouse.status].label}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="flex flex-col gap-2">
          <SectionTitle>최근 이동 5건</SectionTitle>
          {data.recentMovements.length === 0 ? (
            <p className="text-caption text-ter">이동 기록이 없습니다.</p>
          ) : (
            <ul className="flex flex-col">
              {data.recentMovements.map((movement, index) => (
                <li
                  key={`${movement.createdAt}-${index}`}
                  className="flex items-center gap-3 border-b border-line py-2 last:border-b-0"
                >
                  <Badge tone={MOVEMENT_TYPE_TONE[movement.movementType]}>
                    {MOVEMENT_TYPE_LABEL[movement.movementType]}
                  </Badge>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-caption text-text tabular-nums">
                      {toDateTime(movement.createdAt)}
                    </span>
                    <span className="truncate text-caption text-ter">
                      {movement.warehouseCode},{' '}
                      {performerLabel(
                        movement.performedBy,
                        movement.performedByName,
                      )}
                    </span>
                  </div>
                  <span
                    className={`text-body-strong tabular-nums ${movement.quantityChange < 0 ? 'text-red-fg' : 'text-blueD'}`}
                  >
                    {movement.quantityChange > 0 ? '+' : ''}
                    {formatNumber(movement.quantityChange)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {(actions || onAdjust) && (
        <div className="flex shrink-0 flex-col gap-2 border-t border-line px-5 py-3">
          <div className="flex justify-end gap-2">
            {actions}
            {onAdjust && (
              <Button
                variant="primary"
                icon="plus"
                disabled={!data.active}
                onClick={() => onAdjust(data)}
              >
                재고 조정
              </Button>
            )}
          </div>
          {onAdjust && !data.active && (
            <p className="text-right text-caption text-sub">
              비활성 부품은 조정할 수 없습니다.
            </p>
          )}
        </div>
      )}
    </aside>
  )
}
