import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useUpdateItem } from '../api/items'
import type { Item } from '../model/types'

type ItemStatusModalProps = {
  item: Item
  onClose: () => void
}

/**
 * IM-01m 부품 비활성화, 비활성 해제 확인 모달
 * - 활성 부품 -> 비활성화 (삭제 대신 active false, 거래 이력은 그대로)
 * - 비활성 부품 -> 다시 활성화
 */
export function ItemStatusModal({ item, onClose }: ItemStatusModalProps) {
  const [error, setError] = useState<ApiError>()
  const updateItem = useUpdateItem()

  const deactivating = item.active
  const action = deactivating ? '비활성화' : '비활성 해제'

  // 처리 중에는 닫지 않음 (요청 결과 놓치지 않게)
  const close = () => {
    if (!updateItem.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    updateItem.mutate(
      { sku: item.sku, input: { active: !deactivating } },
      {
        onSuccess: () => {
          toast.success(`${item.name} (${item.sku}) 부품을 ${action}했습니다.`)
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
      title={
        deactivating ? '부품을 비활성화할까요?' : '부품을 다시 활성화할까요?'
      }
      description={
        deactivating
          ? '비활성 부품은 새 구매주문과 발주요청에서 고를 수 없습니다.'
          : '활성화하면 새 구매주문과 발주요청에서 다시 고를 수 있습니다.'
      }
      width={540}
      footer={
        <>
          <Button onClick={close} disabled={updateItem.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={updateItem.isPending}
          >
            {action}
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={56}
        items={[
          { label: '부품명', value: item.name },
          { label: 'SKU', value: item.sku },
          { label: '분류', value: item.category },
        ]}
      />
      {deactivating && (
        <Notice>
          기존 재고, 구매주문, 발주요청은 그대로 처리됩니다. 언제든 다시
          활성화할 수 있습니다.
        </Notice>
      )}
    </Modal>
  )
}
