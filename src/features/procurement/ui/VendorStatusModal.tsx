import { useState } from 'react'
import type { VendorSummary } from '../model/types'
import { ApiError } from '@/shared/api/client'
import { useUpdateVendor } from '../api/vendors'
import { toast } from '@/shared/ui/toast/toastStore'
import { Notice } from '@/shared/ui/notice/Notice'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Button } from '@/shared/ui/button/Button'
import { Modal } from '@/shared/ui/modal/Modal'

type VendorStatusModalProps = {
  vendor: VendorSummary
  onClose: () => void
}

/**
 * PO-04x 공급사 거래 중단(비활성화), 재개(활성화) 확인 모달
 * - 활성 공급사 -> 비활성화, 비활성 공급사 -> 활성화
 */
export function VendorStatusModal({ vendor, onClose }: VendorStatusModalProps) {
  const [error, setError] = useState<ApiError>()
  const updateVendor = useUpdateVendor()

  // 지금 활성 => 비활성화
  const deactivating = vendor.active
  const action = deactivating ? '비활성화' : '활성화'

  // 처리 중에는 닫지 않음 (요청 결과 놓치지 않게)
  const close = () => {
    if (!updateVendor.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    updateVendor.mutate(
      { code: vendor.code, input: { active: !deactivating } },
      {
        onSuccess: () => {
          toast.success(
            `${vendor.name} (${vendor.code}) 공급사를 ${action}했습니다.`,
          )
          onClose()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  `${action}하지 못했습니다. 다시 시도하세요.`,
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={`공급사를 ${action}할까요?`}
      description={
        deactivating
          ? '비활성 공급사는 새 구매주문에서 고를 수 없습니다.'
          : '다시 활성화하면 새 구매주문에서 고를 수 있습니다.'
      }
      width={520}
      footer={
        <>
          <Button onClick={close} disabled={updateVendor.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={updateVendor.isPending}
          >
            {action}
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={84}
        items={[
          { label: '공급사명', value: vendor.name },
          { label: '공급사 코드', value: vendor.code },
        ]}
      />
      {deactivating && (
        <Notice>
          진행 중인 구매주문은 그대로 유지되고 입고까지 처리할 수 있습니다.
          언제든 다시 활성화할 수 있습니다.
        </Notice>
      )}
    </Modal>
  )
}
