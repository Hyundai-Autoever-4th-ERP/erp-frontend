import { ApiError } from '@/shared/api/client'
import type { Warehouse } from '../model/types'
import { useUpdateWarehouse, useWarehouses } from '../api/warehouses'
import { Notice } from '@/shared/ui/notice/Notice'
import { Modal } from '@/shared/ui/modal/Modal'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Button } from '@/shared/ui/button/Button'
import { useState } from 'react'
import { WAREHOUSE_TYPE_LABEL } from '../model/labels'
import { toast } from '@/shared/ui/toast/toastStore'

type WarehouseStatusModalProps = {
  warehouse: Warehouse
  onClose: () => void
}

/**
 * WH-01 창고 비활성화, 활성화 확인 모달
 * - 활성 창고면 비활성화, 비활성 창고면 다시 활성화 묻는다
 * - 공급 중인 지점이 있거나 공급 창고가 비활성이면 서버 오류 문구 그대로 보여줌
 */
export function WarehouseStatusModal({
  warehouse,
  onClose,
}: WarehouseStatusModalProps) {
  const [error, setError] = useState<ApiError>()
  const updateWarehouse = useUpdateWarehouse()
  const { data: warehouses = [] } = useWarehouses()

  // 지금 활성이면 이번 동작은 비활성화
  const deactivating = warehouse.active
  const action = deactivating ? '비활성화' : '활성화'
  const supplyName = warehouses.find(
    (item) => item.code === warehouse.supplyWarehouseCode,
  )?.name

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!updateWarehouse.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    updateWarehouse.mutate(
      { id: warehouse.id, input: { active: !deactivating } },
      {
        onSuccess: () => {
          toast.success(
            `${warehouse.name} (${warehouse.code}) 창고를 ${action}했습니다.`,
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
      title={`창고를 ${action}할까요?`}
      description={
        deactivating
          ? '이 창고에서 부품을 받는 활성 지점이 있으면 비활성화할 수 없습니다.'
          : '지점 창고는 공급 창고가 활성 본사 창고일 때만 활성화할 수 있습니다.'
      }
      width={540}
      footer={
        <>
          <Button onClick={close} disabled={updateWarehouse.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={updateWarehouse.isPending}
          >
            {action}
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={72}
        items={[
          { label: '창고명', value: warehouse.name },
          { label: '창고 코드', value: warehouse.code },
          { label: '유형', value: WAREHOUSE_TYPE_LABEL[warehouse.type] },
          ...(warehouse.supplyWarehouseCode === null
            ? []
            : [
                {
                  label: '공급 창고',
                  value: supplyName ?? warehouse.supplyWarehouseCode,
                },
              ]),
        ]}
      />
      {deactivating && (
        <Notice>
          비활성 창고는 목록에 비활성으로 남고, 언제든 다시 활성화할 수
          있습니다.
        </Notice>
      )}
    </Modal>
  )
}
