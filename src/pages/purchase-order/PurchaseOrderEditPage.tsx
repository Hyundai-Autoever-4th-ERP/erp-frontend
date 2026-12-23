// PO-03e 작성 중 구매주문 수정

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useItems } from '@/features/item/api/items'
import type { Item } from '@/features/item/model/types'
import {
  usePurchaseOrder,
  useUpdatePurchaseOrder,
} from '@/features/procurement/api/purchaseOrders'
import type {
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  UpdatePurchaseOrderInput,
} from '@/features/procurement/model/types'
import {
  CONFLICT_MESSAGE,
  isConflict,
} from '@/features/procurement/model/purchaseOrder'
import { PurchaseOrderConfirmModal } from '@/features/procurement/ui/PurchaseOrderConfirmModal'
import { ApiError } from '@/shared/api/client'
import { focusFirstInvalid } from '@/shared/lib/focusFirstInvalid'
import { useLeaveGuard } from '@/shared/lib/useLeaveGuard'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { toast } from '@/shared/ui/toast/toastStore'
import { PurchaseOrderForm } from './PurchaseOrderForm'
import {
  quantityOf,
  summarize,
  toLineInputs,
  usePurchaseOrderOptions,
  type PurchaseOrderFormValues,
} from './purchaseOrderDraft'

/** 상세 응답을 입력 영역 값으로 (단위는 상세에 없어서 부품 목록에서 찾음) */
function toFormValues(
  order: PurchaseOrderDetail,
  items: Item[],
): PurchaseOrderFormValues {
  const unitBySku = new Map(items.map((item) => [item.sku, item.unit]))
  return {
    vendorCode: order.vendorCode,
    warehouseCode: order.targetWarehouseCode,
    expectedArrival: order.expectedArrival,
    note: order.note ?? '',
    lines: order.lines.map((line) => ({
      sku: line.sku,
      name: line.name,
      unit: unitBySku.get(line.sku) ?? '',
      unitPrice: line.unitPrice,
      quantity: String(line.quantity),
    })),
  }
}

// 품목 비교용 문자열 (SKU와 수량이 순서대로 같으면 안 바뀐 것)
const linesKey = (values: PurchaseOrderFormValues) =>
  values.lines.map((line) => `${line.sku}:${quantityOf(line)}`).join(',')

/** 처음 값과 비교해 바뀐 항목만 모음 (PATCH는 보낸 항목만 바뀜) */
function toChanges(
  initial: PurchaseOrderFormValues,
  values: PurchaseOrderFormValues,
): UpdatePurchaseOrderInput {
  const changes: UpdatePurchaseOrderInput = {}
  if (values.warehouseCode !== initial.warehouseCode) {
    changes.targetWarehouseCode = values.warehouseCode
  }
  if (values.expectedArrival !== initial.expectedArrival) {
    changes.expectedArrival = values.expectedArrival
  }
  // 메모를 다 지우면 ''을 보내서 서버에서도 지움
  if (values.note.trim() !== initial.note.trim()) {
    changes.note = values.note.trim()
  }
  if (linesKey(values) !== linesKey(initial)) {
    changes.lines = toLineInputs(values.lines)
  }
  return changes
}
export function PurchaseOrderEditPage() {
  const { id: poNumber = '' } = useParams()
  const navigate = useNavigate()
  const detailPath = `/purchase-orders/${poNumber}`
  const { data: order, isPending, error, refetch } = usePurchaseOrder(poNumber)
  // 상세에 없는 단위를 채우려고 이 발주의 부품만 조회
  const items = useItems(
    {
      skus: order?.lines.map((line) => line.sku).join(','),
      page: 0,
      size: 100,
    },
    { enabled: order !== undefined },
  )

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: '구매주문(PO)', to: '/purchase-orders' },
        { label: poNumber, to: detailPath },
        { label: '수정' },
      ]}
    />
  )

  if (isPending || (order && items.isPending)) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={`${poNumber} 수정`} />
        <StateView title="구매주문을 불러오는 중입니다." />
      </>
    )
  }

  if (error || !order) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <>
        {breadcrumb}
        <StateView
          icon={notFound ? 'inbox' : 'alert'}
          tone={notFound ? 'neutral' : 'red'}
          title={
            notFound
              ? '구매주문을 찾을 수 없습니다'
              : '구매주문을 불러오지 못했습니다'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate('/purchase-orders')}>
                목록으로
              </Button>
            </>
          }
        />
      </>
    )
  }
  if (order.status !== 'DRAFT') {
    return (
      <>
        {breadcrumb}
        <StateView
          icon="ban"
          title="작성 중인 구매주문만 수정할 수 있습니다"
          description="확정된 구매주문을 바꾸려면 취소하고 다시 작성하세요."
          actions={
            <Button onClick={() => navigate(detailPath)}>상세로 가기</Button>
          }
        />
      </>
    )
  }

  return (
    <>
      {breadcrumb}
      {/* 불러온 값으로 입력 영역을 한 번만 채우려고 따로 그림 */}
      <EditForm
        key={order.poNumber}
        order={order}
        initial={toFormValues(order, items.data?.content ?? [])}
      />
    </>
  )
}

function EditForm({
  order,
  initial,
}: {
  order: PurchaseOrderDetail
  initial: PurchaseOrderFormValues
}) {
  const navigate = useNavigate()
  const detailPath = `/purchase-orders/${order.poNumber}`
  const [values, setValues] = useState(initial)
  // 화면을 연 시점의 version (상세를 다시 불러와도 바꾸지 않아야 그 사이 다른 사람의 수정을 서버가 알아챔)
  const [version] = useState(order.version)
  const [error, setError] = useState<ApiError>()
  // 저장이나 확정을 한 번 눌렀으면 빈 필수 칸에 오류 문구
  const [submitted, setSubmitted] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const updatePurchaseOrder = useUpdatePurchaseOrder()
  const { vendorOptions, warehouseOptions } = usePurchaseOrderOptions(
    order.targetWarehouseCode,
  )
  const { totalAmount, lineSummary, filled } = summarize(values)
  const changes = toChanges(initial, values)
  const dirty = Object.keys(changes).length > 0
  // 고친 내용이 있으면 떠날 때 확인 (저장에 성공해서 이동할 때는 막지 않음)
  const { blocker, allowLeave } = useLeaveGuard(dirty)
  const vendorLabel = `${order.vendorName} (${order.vendorCode})`

  // 확정 모달에 보여 줄 내용 (작성 요청과 모양이 같음)
  const input: CreatePurchaseOrderInput = {
    vendorCode: values.vendorCode,
    targetWarehouseCode: values.warehouseCode,
    expectedArrival: values.expectedArrival,
    note: values.note.trim() || undefined,
    lines: toLineInputs(values.lines),
  }

  // 입력을 고치면 지난 저장 오류는 지움
  const changeValues = (next: PurchaseOrderFormValues) => {
    setValues(next)
    setError(undefined)
  }

  // 저장: 바뀐 항목만 보내고 상세로
  // 저장과 확정 모두 같은 검사: 빈 칸이 있으면 오류 문구와 첫 오류 칸으로
  const check = () => {
    setSubmitted(true)
    setError(undefined)
    if (!filled) focusFirstInvalid()
    return filled
  }

  // 저장: 바뀐 항목만 보내고 상세로 (고친 게 없으면 버튼이 꺼져 있음)
  const save = () => {
    if (!dirty || !check() || updatePurchaseOrder.isPending) return
    updatePurchaseOrder.mutate(
      { poNumber: order.poNumber, version, input: changes },
      {
        onSuccess: () => {
          toast.success(`${order.poNumber} 구매주문을 저장했습니다.`)
          allowLeave()
          navigate(detailPath)
        },
        onError: (err) => {
          // 그 사이 다른 사람이 바꿨으면 입력값을 다시 보내지 않고 상세에서 최신 내용을 확인하게 함
          // (품목은 통째로 바뀌어서 다시 보내면 다른 사람이 추가한 품목이 지워짐)
          if (isConflict(err)) {
            toast.danger(CONFLICT_MESSAGE)
            allowLeave()
            navigate(detailPath)
            return
          }
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '저장하지 못했습니다. 다시 시도하세요.',
                ),
          )
        },
      },
    )
  }

  return (
    <>
      <PageHeader
        title={`${order.poNumber} 수정`}
        description="작성 중인 구매주문만 수정할 수 있습니다. 원래 있던 품목은 작성 시점 단가가 유지됩니다."
      />

      {error && <Notice tone="danger">{error.message}</Notice>}

      <PurchaseOrderForm
        values={values}
        onChange={changeValues}
        vendorOptions={vendorOptions}
        warehouseOptions={warehouseOptions}
        lockedVendorLabel={vendorLabel}
        submitted={submitted}
      />

      {/* 품목이 많아도 버튼이 보이게 화면 아래에 고정 */}
      <div className="sticky bottom-0 z-10 -mx-7 flex items-center justify-end gap-2 border-t border-line bg-page/95 px-7 py-3 backdrop-blur-sm">
        {submitted && !filled && (
          <span className="mr-auto text-caption text-red-fg">
            빨간 문구가 있는 칸을 확인하세요.
          </span>
        )}
        <Button
          onClick={() => navigate(detailPath)}
          disabled={updatePurchaseOrder.isPending}
        >
          취소
        </Button>
        <Button
          onClick={save}
          disabled={!dirty}
          busy={updatePurchaseOrder.isPending}
        >
          저장
        </Button>
        <Button
          variant="primary"
          icon="check"
          onClick={() => {
            if (check()) setConfirming(true)
          }}
          disabled={updatePurchaseOrder.isPending}
        >
          저장하고 확정
        </Button>
      </div>

      {confirming && (
        <PurchaseOrderConfirmModal
          input={input}
          edit={{ poNumber: order.poNumber, version, changes }}
          vendorLabel={vendorLabel}
          warehouseLabel={
            warehouseOptions.find(
              (option) => option.value === values.warehouseCode,
            )?.label ?? values.warehouseCode
          }
          lineSummary={lineSummary}
          totalAmount={totalAmount}
          onClose={() => setConfirming(false)}
          onLeave={allowLeave}
        />
      )}

      {/* 고친 내용이 있는 채로 다른 화면으로 가려 할 때 */}
      {blocker.state === 'blocked' && (
        <Modal
          open
          onClose={() => blocker.reset()}
          title="고친 내용이 사라집니다"
          description="저장하지 않고 나가면 고친 내용이 사라집니다."
          width={440}
          footer={
            <>
              <Button onClick={() => blocker.reset()}>계속 수정</Button>
              <Button variant="danger" onClick={() => blocker.proceed()}>
                나가기
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
