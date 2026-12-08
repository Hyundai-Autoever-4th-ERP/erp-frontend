import { useId, useState, type FormEvent } from 'react'
import type { UpdateWarehouseInput, Warehouse } from '../model/types'
import { ApiError } from '@/shared/api/client'
import { useUpdateWarehouse, useWarehouses } from '../api/warehouses'
import { toast } from '@/shared/ui/toast/toastStore'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Modal } from '@/shared/ui/modal/Modal'
import { Select } from '@/shared/ui/select/Select'
import { Input } from '@/shared/ui/input/Input'
import { Button } from '@/shared/ui/button/Button'
import { Notice } from '@/shared/ui/notice/Notice'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { WAREHOUSE_TYPE_LABEL } from '../model/labels'

type WarehouseEditModalProps = {
  warehouse: Warehouse
  onClose: () => void
}

/**
 * WH-01 창고 정보 수정 모달
 * - 코드와 유형은 바꿀 수 없어서 보기만 함
 * - 바꾼 항목만 보내고 바뀐 값 없으면 저장 버튼 활성 X
 */
export function WarehouseEditModal({
  warehouse,
  onClose,
}: WarehouseEditModalProps) {
  const formId = useId()
  // 지금 값으로 칸 채워서 시작
  const [name, setName] = useState(warehouse.name)
  const [address, setAddress] = useState(warehouse.address)
  const [supplyWarehouseCode, setSupplyWarehouseCode] = useState(
    warehouse.supplyWarehouseCode ?? '',
  )
  const [error, setError] = useState<ApiError>()
  const updateWarehouse = useUpdateWarehouse()
  const { data: warehouses = [] } = useWarehouses()

  const isBranch = warehouse.type === 'BRANCH'
  // 활성 본사 창고만 고를 수 있음 (지금 공급 창고는 비활성이어도 보이게 남김)
  const supplyOptions = warehouses
    .filter(
      (item) =>
        item.type === 'HQ' &&
        (item.active || item.code === warehouse.supplyWarehouseCode),
    )
    .map((item) => ({ value: item.code, label: `${item.name} (${item.code})` }))

  // 바뀐 항목만 모아서 보냄
  const input: UpdateWarehouseInput = {}
  if (name.trim() !== warehouse.name) input.name = name.trim()
  if (address.trim() !== warehouse.address) input.address = address.trim()
  if (isBranch && supplyWarehouseCode !== warehouse.supplyWarehouseCode) {
    input.supplyWarehouseCode = supplyWarehouseCode
  }
  const changed = Object.keys(input).length > 0
  const filled = name.trim() !== '' && address.trim() !== ''

  // 입력을 고치면 지난 저장 오류는 다 지운다
  const clearError = () => setError(undefined)

  // 저장 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!updateWarehouse.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!changed || !filled || updateWarehouse.isPending) return

    updateWarehouse.mutate(
      { id: warehouse.id, input },
      {
        onSuccess: (updated) => {
          toast.success(
            `${updated.name} (${updated.code}) 창고 정보를 수정했습니다.`,
          )
          onClose()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '저장하지 못했습니다. 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title="창고 정보 수정"
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={updateWarehouse.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!changed || !filled}
            busy={updateWarehouse.isPending}
          >
            저장
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={72}
        items={[
          { label: '창고 코드', value: warehouse.code },
          { label: '유형', value: WAREHOUSE_TYPE_LABEL[warehouse.type] },
        ]}
      />

      {/* 저장 버튼은 footer에 있어서 form 속성으로 이 form과 연결함 */}
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4.5"
      >
        <FormField label="창고명" required>
          <Input
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              clearError()
            }}
            maxLength={100}
            data-autofocus
          />
        </FormField>
        <FormField label="주소" required>
          <Input
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              clearError()
            }}
            maxLength={200}
          />
        </FormField>
        {isBranch && (
          <FormField
            label="공급 창고"
            required
            help="이 지점에 부품을 보내는 본사 창고"
          >
            <Select
              options={supplyOptions}
              value={supplyWarehouseCode}
              onChange={(code) => {
                setSupplyWarehouseCode(code)
                clearError()
              }}
            />
          </FormField>
        )}
      </form>
    </Modal>
  )
}
