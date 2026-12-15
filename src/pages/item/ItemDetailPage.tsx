// IM-03 부품 상세

import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  useItem,
  useItemCatalog,
  useItemPriceHistory,
} from '@/features/item/api/items'
import { canManageItems } from '@/features/item/model/permissions'
import type {
  ItemCatalogDetail,
  PriceChange,
} from '@/features/item/model/types'
import { ItemDeactivateModal } from '@/features/item/ui/ItemDeactivateModal'
import { ApiError } from '@/shared/api/client'
import { toDateTime } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'

// 변동 금액 (오르면 +, 내리면 -)
const priceDiff = (change: PriceChange) => {
  const diff = change.newPrice - change.oldPrice
  return `${diff > 0 ? '+' : ''}${formatNumber(diff)}`
}

const PRICE_COLUMNS: TableColumn<PriceChange>[] = [
  {
    key: 'changedAt',
    header: '변경 일시',
    width: 150,
    render: (change) => toDateTime(change.changedAt),
  },
  {
    key: 'oldPrice',
    header: '이전 단가 (원)',
    align: 'right',
    render: (change) => formatNumber(change.oldPrice),
  },
  {
    key: 'newPrice',
    header: '변경 단가 (원)',
    align: 'right',
    render: (change) => formatNumber(change.newPrice),
  },
  {
    key: 'diff',
    header: '변동 (원)',
    width: 110,
    align: 'right',
    render: (change) => (
      <span
        className={
          change.newPrice > change.oldPrice ? 'text-red-fg' : 'text-blueD'
        }
      >
        {priceDiff(change)}
      </span>
    ),
  },
]

/** 제조사, 호환 차종, 단위 환산 (등록 안 된 값은 -) */
function catalogItems(catalog: ItemCatalogDetail) {
  return [
    { label: '제조사', value: catalog.manufacturer?.name ?? '-' },
    {
      label: '호환 차종',
      value:
        catalog.vehicleModels.length > 0
          ? catalog.vehicleModels.map((model) => model.name).join(', ')
          : '-',
    },
    { label: '기준 단위', value: catalog.baseUnit },
    {
      label: '단위 환산',
      value:
        catalog.unitFactors.length > 0 ? (
          <div className="flex flex-col">
            {catalog.unitFactors.map((factor) => (
              <span key={factor.unit} className="tabular-nums">
                1 {factor.unit} = {formatNumber(factor.baseQuantity)}{' '}
                {catalog.baseUnit}
              </span>
            ))}
          </div>
        ) : (
          '기준 단위만 사용'
        ),
    },
  ]
}

export function ItemDetailPage() {
  const { id: sku = '' } = useParams()
  const navigate = useNavigate()
  // 목록에서 넘겨준 검색 조건 (경로 표시로 돌아갈 때 그대로 보이게)
  const listSearch = (useLocation().state as { listSearch?: string } | null)
    ?.listSearch
  const listPath = `/items${listSearch ?? ''}`
  const role = useSessionStore((state) => state.user?.role)
  const [deactivating, setDeactivating] = useState(false)

  const { data: item, isPending, error, refetch } = useItem(sku)
  const prices = useItemPriceHistory(sku)
  const catalog = useItemCatalog(sku)

  const breadcrumb = (
    <Breadcrumb
      items={[{ label: '부품 마스터', to: listPath }, { label: sku }]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={sku} />
        <StateView title="부품을 불러오는 중입니다." />
      </>
    )
  }

  if (error || !item) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <>
        {breadcrumb}
        <StateView
          icon={notFound ? 'inbox' : 'alert'}
          tone={notFound ? 'neutral' : 'red'}
          title={
            notFound ? '부품을 찾을 수 없습니다' : '부품을 불러오지 못했습니다'
          }
          description={
            notFound
              ? `${sku} 부품이 없습니다. SKU를 확인하세요.`
              : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate(listPath)}>목록으로</Button>
            </>
          }
        />
      </>
    )
  }

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={item.name}
        badges={
          item.active ? (
            <Badge tone="green">활성</Badge>
          ) : (
            <Badge tone="gray">비활성</Badge>
          )
        }
        description={`${item.sku}, ${item.category}`}
        actions={
          canManageItems(role) &&
          item.active && (
            <Button variant="danger" onClick={() => setDeactivating(true)}>
              비활성화
            </Button>
          )
        }
      />

      {!item.active && (
        <Notice>
          비활성 부품입니다. 새 구매주문과 발주요청에서 고를 수 없고, 지난 거래
          이력은 그대로 남아 있습니다.
        </Notice>
      )}

      <div className="flex items-start gap-4">
        <div className="flex w-90 shrink-0 flex-col gap-4">
          <Card title="기본 정보">
            <KeyValue
              labelWidth={104}
              items={[
                { label: 'SKU', value: item.sku },
                { label: '부품명', value: item.name },
                { label: '분류', value: item.category },
                { label: '단위', value: item.unit },
                {
                  label: '현재 단가',
                  value: `${formatNumber(item.unitPrice)}원`,
                },
                {
                  label: '안전재고 (기본)',
                  value: `${formatNumber(item.safetyStock)} ${item.unit}`,
                },
              ]}
            />
          </Card>
          <Card title="제조사, 호환 차종">
            {catalog.isPending ? (
              <p className="text-caption text-sub">불러오는 중입니다.</p>
            ) : catalog.isError ? (
              <Notice tone="danger">
                제조사, 호환 차종을 불러오지 못했습니다.
              </Notice>
            ) : (
              <KeyValue labelWidth={104} items={catalogItems(catalog.data)} />
            )}
          </Card>
        </div>

        <Card
          title="단가 변경 이력"
          right="최신순, 이미 작성된 구매주문은 작성 시점 단가 유지"
          className="min-w-0 flex-1"
        >
          {prices.isError ? (
            <Notice tone="danger">단가 변경 이력을 불러오지 못했습니다.</Notice>
          ) : (
            <Table
              columns={PRICE_COLUMNS}
              rows={prices.data ?? []}
              rowKey={(change) => change.id}
              loading={prices.isPending}
              empty="단가가 바뀐 적이 없습니다."
            />
          )}
        </Card>
      </div>

      {deactivating && (
        <ItemDeactivateModal
          item={item}
          onClose={() => setDeactivating(false)}
        />
      )}
    </>
  )
}
