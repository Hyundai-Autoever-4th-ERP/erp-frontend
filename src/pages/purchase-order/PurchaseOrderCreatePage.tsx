// PO-02 구매주문 작성

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCreatePurchaseOrder } from '@/features/procurement/api/purchaseOrders'
import type { CreatePurchaseOrderInput } from '@/features/procurement/model/types'
import { PurchaseOrderConfirmModal } from '@/features/procurement/ui/PurchaseOrderConfirmModal'
import { ApiError } from '@/shared/api/client'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { toast } from '@/shared/ui/toast/toastStore'
import { PurchaseOrderForm } from './purchaseOrderForm'
import {
  EMPTY_FORM,
  summarize,
  toLineInputs,
  usePurchaseOrderOptions,
  type PurchaseOrderFormValues,
} from './purchaseOrderDraft'

export function PurchaseOrderCreatePage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<PurchaseOrderFormValues>(EMPTY_FORM)
  const [error, setError] = useState<ApiError>()
  // 확정 확인 모달 열림
  const [confirming, setConfirming] = useState(false)
  const createPurchaseOrder = useCreatePurchaseOrder()
  const { vendorOptions, warehouseOptions } = usePurchaseOrderOptions()
  const { totalAmount, lineSummary, filled } = summarize(values)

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

  // 임시 저장: 작성 중으로 저장하고 목록으로
  const saveDraft = () => {
    if (!filled || createPurchaseOrder.isPending) return
    createPurchaseOrder.mutate(input, {
      onSuccess: (order) => {
        toast.success(`${order.poNumber} 구매주문을 임시 저장했습니다.`)
        navigate('/purchase-orders')
      },
      onError: (err) =>
        setError(
          err instanceof ApiError
            ? err
            : new ApiError('UNKNOWN', '저장하지 못했습니다. 다시 시도하세요.'),
        ),
    })
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: '구매주문(PO)', to: '/purchase-orders' },
          { label: '새 구매주문' },
        ]}
      />
      <PageHeader
        title="새 구매주문"
        description="임시 저장하면 작성 중으로 남고, 확정하면 공급사에 전달됩니다."
      />

      {error && <Notice tone="danger">{error.message}</Notice>}

      <PurchaseOrderForm
        values={values}
        onChange={changeValues}
        vendorOptions={vendorOptions}
        warehouseOptions={warehouseOptions}
      />

      <div className="flex justify-end gap-2">
        <Button
          onClick={() => navigate('/purchase-orders')}
          disabled={createPurchaseOrder.isPending}
        >
          취소
        </Button>
        <Button
          onClick={saveDraft}
          disabled={!filled}
          busy={createPurchaseOrder.isPending}
        >
          임시 저장
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            setError(undefined)
            setConfirming(true)
          }}
          disabled={!filled || createPurchaseOrder.isPending}
        >
          확정
        </Button>
      </div>

      {confirming && (
        <PurchaseOrderConfirmModal
          input={input}
          vendorLabel={
            vendorOptions.find((option) => option.value === values.vendorCode)
              ?.label ?? values.vendorCode
          }
          warehouseLabel={
            warehouseOptions.find(
              (option) => option.value === values.warehouseCode,
            )?.label ?? values.warehouseCode
          }
          lineSummary={lineSummary}
          totalAmount={totalAmount}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  )
}
