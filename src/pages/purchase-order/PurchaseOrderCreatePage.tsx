// PO-02 구매주문 작성

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCreatePurchaseOrder } from '@/features/procurement/api/purchaseOrders'
import type { CreatePurchaseOrderInput } from '@/features/procurement/model/types'
import { PurchaseOrderConfirmModal } from '@/features/procurement/ui/PurchaseOrderConfirmModal'
import { ApiError } from '@/shared/api/client'
import { focusFirstInvalid } from '@/shared/lib/focusFirstInvalid'
import { useLeaveGuard } from '@/shared/lib/useLeaveGuard'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { toast } from '@/shared/ui/toast/toastStore'
import { PurchaseOrderForm } from './PurchaseOrderForm'
import {
  EMPTY_FORM,
  summarize,
  toLineInputs,
  usePurchaseOrderOptions,
  type PurchaseOrderFormValues,
} from './purchaseOrderDraft'

const LIST_PATH = '/purchase-orders'

export function PurchaseOrderCreatePage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<PurchaseOrderFormValues>(EMPTY_FORM)
  const [error, setError] = useState<ApiError>()
  // 저장이나 확정을 한 번 눌렀으면 빈 필수 칸에 오류 문구
  const [submitted, setSubmitted] = useState(false)
  // 확정 확인 모달 열림
  const [confirming, setConfirming] = useState(false)
  const createPurchaseOrder = useCreatePurchaseOrder()
  const { vendorOptions, warehouseOptions } = usePurchaseOrderOptions()
  const { totalAmount, lineSummary, filled } = summarize(values)

  // 입력이 있으면 떠날 때 확인 (저장에 성공해서 이동할 때는 막지 않음)
  const dirty =
    values.vendorCode !== '' ||
    values.warehouseCode !== '' ||
    values.expectedArrival !== '' ||
    values.note.trim() !== '' ||
    values.lines.length > 0
  const { blocker, allowLeave } = useLeaveGuard(dirty)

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

  // 임시 저장과 확정 모두 같은 검사: 버튼은 항상 눌리고, 빈 칸이 있으면 오류 문구와 첫 오류 칸으로
  const check = () => {
    setSubmitted(true)
    setError(undefined)
    if (!filled) focusFirstInvalid()
    return filled
  }

  // 임시 저장: 작성 중으로 저장하고 목록으로
  const saveDraft = () => {
    if (!check() || createPurchaseOrder.isPending) return
    createPurchaseOrder.mutate(input, {
      onSuccess: (order) => {
        toast.success(`${order.poNumber} 구매주문을 임시 저장했습니다.`)
        allowLeave()
        navigate(LIST_PATH)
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
          { label: '구매주문(PO)', to: LIST_PATH },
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
          onClick={() => navigate(LIST_PATH)}
          disabled={createPurchaseOrder.isPending}
        >
          취소
        </Button>
        <Button onClick={saveDraft} busy={createPurchaseOrder.isPending}>
          임시 저장
        </Button>
        <Button
          variant="primary"
          icon="check"
          onClick={() => {
            if (check()) setConfirming(true)
          }}
          disabled={createPurchaseOrder.isPending}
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
          onLeave={allowLeave}
        />
      )}

      {/* 입력이 있는 채로 다른 화면으로 가려 할 때 */}
      {blocker.state === 'blocked' && (
        <Modal
          open
          onClose={() => blocker.reset()}
          title="작성 중인 내용이 사라집니다"
          description="저장하지 않고 나가면 입력한 내용이 사라집니다. 나중에 이어서 쓰려면 임시 저장하세요."
          width={440}
          footer={
            <>
              <Button onClick={() => blocker.reset()}>계속 작성</Button>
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
