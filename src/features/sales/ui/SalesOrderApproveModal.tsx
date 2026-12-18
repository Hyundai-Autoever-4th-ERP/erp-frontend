import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useApproveSalesOrder } from '../api/salesOrders'
import type { SalesOrderDetail } from '../model/types'

// 승인 처리 중으로 남는 오류 (다시 승인하면 결과가 정해짐)
const STILL_APPROVING_CODE = 'SALES_ORDER_STILL_APPROVING'

type SalesOrderApproveModalProps = {
  order: SalesOrderDetail
  /** 요청 지점 이름, 예: 서울 강남지점 (WH-BR-001) */
  branchLabel: string
  /** 재고를 예약할 공급 본사 창고 이름 */
  supplyLabel: string
  /** 품목 요약, 예: 2개 품목, 3 EA, 1 SET */
  lineSummary: string
  /** 가용 재고가 요청 수량보다 적은 품목 이름 */
  shortItems: string[]
  /** 승인 처리 중인 요청서를 다시 승인하는 경우 */
  retry: boolean
  onClose: () => void
}

/**
 * 발주 요청 승인 확인 (HQ_MANAGER)
 * - 요청 수량 그대로, 요청 지점의 공급 본사 창고에서 재고를 예약함 (승인 수량 편집, 창고 선택 없음)
 * - 가용 재고가 부족한 품목이 있으면 미리 경고 (서버도 부족하면 409로 막음)
 */
export function SalesOrderApproveModal({
  order,
  branchLabel,
  supplyLabel,
  lineSummary,
  shortItems,
  retry,
  onClose,
}: SalesOrderApproveModalProps) {
  const approveSalesOrder = useApproveSalesOrder()
  const [error, setError] = useState<string>()

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!approveSalesOrder.isPending) onClose()
  }

  const submit = () => {
    if (approveSalesOrder.isPending) return
    setError(undefined)
    approveSalesOrder.mutate(
      { soNumber: order.soNumber },
      {
        onSuccess: () => {
          toast.success(
            `${order.soNumber} 발주 요청을 승인했습니다. 출고 대기로 바뀌었습니다.`,
          )
          onClose()
        },
        onError: (err) => {
          const status = err instanceof ApiError ? err.status : undefined
          if (status === 403) {
            toast.danger('발주 요청을 승인할 권한이 없습니다.')
            onClose()
            return
          }
          // 결과를 모름: 승인 처리 중으로 남음, 상세의 안내와 다시 승인 버튼으로
          if (
            status === undefined ||
            status >= 500 ||
            (err instanceof ApiError && err.code === STILL_APPROVING_CODE)
          ) {
            toast.danger(
              '승인 결과를 아직 확인하지 못했습니다. 잠시 후 다시 승인을 눌러 결과를 확인하세요.',
            )
            onClose()
            return
          }
          if (
            err instanceof ApiError &&
            err.code === 'SALES_ORDER_INVALID_STATUS'
          ) {
            toast.danger('이미 처리된 요청입니다. 바뀐 상태를 확인하세요.')
            onClose()
            return
          }
          // 409 재고 부족, 공급 창고 사용 중지, 예약 해제: 승인 대기로 남음
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={retry ? `${order.soNumber} 다시 승인` : `${order.soNumber} 승인`}
      description="요청 수량 그대로 공급 본사 창고의 재고를 예약하고, 출고 대기로 바꿉니다. 실제 재고는 출고할 때 빠집니다."
      width={500}
      footer={
        <>
          <Button onClick={close} disabled={approveSalesOrder.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            icon="check"
            onClick={submit}
            busy={approveSalesOrder.isPending}
          >
            {retry ? '다시 승인' : '승인'}
          </Button>
        </>
      }
    >
      {retry && (
        <Notice tone="warn">
          앞선 승인의 재고 예약 결과를 확인하지 못했습니다. 다시 승인하면 처음
          정한 창고로 같은 예약을 확인합니다. 재고는 한 번만 잡힙니다.
        </Notice>
      )}
      {shortItems.length > 0 && (
        <Notice tone="warn">
          가용 재고가 요청보다 적은 품목이 {shortItems.length}개 있습니다 (
          {shortItems.join(', ')}). 승인하면 재고 부족으로 막힐 수 있습니다.
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
      <KeyValue
        labelWidth={88}
        items={[
          { label: '요청 지점', value: branchLabel },
          { label: '공급 창고', value: supplyLabel },
          { label: '품목', value: lineSummary },
          { label: '도착 희망일', value: order.requestedDeliveryDate ?? '-' },
        ]}
      />
    </Modal>
  )
}
