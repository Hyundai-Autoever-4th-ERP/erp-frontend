import { ApiError } from '@/shared/api/client'
import type { Item } from '../model/types'
import { useState } from 'react'
import { useUpdateItem } from '../api/items'
import { toast } from '@/shared/ui/toast/toastStore'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Button } from '@/shared/ui/button/Button'

/**
 * IM-01m 부품 비활성화 확인 모달
 * - 삭제 대신 active 를 false 로 바꿈, 목록에는 비활성으로 남음
 * - 남은 재고와 진행 중 문서는 재고, 발주, 구매 API 연동 후 추가
 */
type ItemDeactivateModalProps = {
  item: Item
  onClose: () => void
}

export function ItemDeactivateModal({
  item,
  onClose,
}: ItemDeactivateModalProps) {
  const [error, setError] = useState<ApiError>()
  const updateItem = useUpdateItem()

  // 처리 중에는 닫지 않음 - 요청 결과 놓치지 않도록 처리
  const close = () => {
    if (!updateItem.isPending) onClose()
  }

  const deactivate = () => {
    setError(undefined)
    updateItem.mutate(
      { sku: item.sku, input: { active: false } },
      {
        onSuccess: () => {
          toast.success(`${item.name} (${item.sku}) 부품을 비활성화했습니다.`)
          onClose()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '비활성화하지 못했습니다. 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title="부품을 비활성화할까요?"
      description="비활성 부품은 새 구매주문과 발주요청에서 고를 수 없습니다."
      width={540}
      footer={
        <>
          <Button onClick={close} disabled={updateItem.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={deactivate}
            busy={updateItem.isPending}
          >
            비활성화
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
      <Notice>
        진행 중인 문서는 그대로 처리됩니다. 언제든 다시 활성화할 수 있습니다.
      </Notice>
    </Modal>
  )
}
