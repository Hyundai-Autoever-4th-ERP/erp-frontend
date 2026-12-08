import {
  RadioGroup,
  type RadioOption,
} from '@/shared/ui/radio-group/RadioGroup'
import type { WarehouseType } from '../model/types'
import { WAREHOUSE_TYPE_LABEL } from '../model/labels'
import { useId, useState, type FormEvent } from 'react'
import { useCreateWarehouse, useWarehouses } from '../api/warehouses'
import { ApiError } from '@/shared/api/client'
import { Modal } from '@/shared/ui/modal/Modal'
import { Button } from '@/shared/ui/button/Button'
import { Notice } from '@/shared/ui/notice/Notice'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Select } from '@/shared/ui/select/Select'
import { Input } from '@/shared/ui/input/Input'
import { toast } from '@/shared/ui/toast/toastStore'

// 창고 코드 = 유형별 앞자리 + 숫자 3자리 (ex: WH-BR-011)
const CODE_PREFIX: Record<WarehouseType, string> = {
  HQ: 'WH-HQ-',
  BRANCH: 'WH-BR-',
}
const CODE_NUMBER_LENGTH = 3

const TYPE_OPTIONS: RadioOption<WarehouseType>[] = [
  {
    value: 'HQ',
    label: WAREHOUSE_TYPE_LABEL.HQ,
    description: '지점 창고에 부품을 보내는 창고',
  },
  {
    value: 'BRANCH',
    label: WAREHOUSE_TYPE_LABEL.BRANCH,
    description: '본사 창고에서 부품을 받는 창고',
  },
]

type FormValues = {
  type: WarehouseType
  /** 앞자리를 뺀 숫자 3자리 */
  codeNumber: string
  name: string
  address: string
  /** 아직 고르지 않았으면 '' */
  supplyWarehouseCode: string
}

const EMPTY_FORM: FormValues = {
  type: 'BRANCH',
  codeNumber: '',
  name: '',
  address: '',
  supplyWarehouseCode: '',
}

type WarehouseCreateModalProps = {
  onClose: () => void
}

/**
 * WH-01m 창고 등록 모달
 * - 필수 칸 다 채워야 함 (등록 버튼 표시)
 * - 공급 창고는 지점일 때만 받고 활성 본사 창고 중에서 고름
 * - 같은 코드 있으면 코드 칸 아래 오류 보여줌
 */
export function WarehouseCreateModal({ onClose }: WarehouseCreateModalProps) {
  const formId = useId()
  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  const [error, setError] = useState<ApiError>()
  const createWarehouse = useCreateWarehouse()
  const { data: warehouses = [] } = useWarehouses()

  const supplyOptions = warehouses
    .filter((warehouse) => warehouse.type === 'HQ' && warehouse.active)
    .map((warehouse) => ({
      value: warehouse.code,
      label: `${warehouse.name} (${warehouse.code})`,
    }))

  // 입력을 고치면 지난 등록 오류는 지운다
  const change = (patch: Partial<FormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const isBranch = form.type === 'BRANCH'
  const duplicate = error?.code === 'DUPLICATE_WAREHOUSE_CODE'
  const filled =
    form.codeNumber.length === CODE_NUMBER_LENGTH &&
    form.name.trim() !== '' &&
    form.address.trim() !== '' &&
    (!isBranch || form.supplyWarehouseCode !== '')

  // 등록 중 닫지 않음
  const close = () => {
    if (!createWarehouse.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!filled || createWarehouse.isPending) return

    createWarehouse.mutate(
      {
        code: CODE_PREFIX[form.type] + form.codeNumber,
        name: form.name.trim(),
        type: form.type,
        address: form.address.trim(),
        // 본사 창고는 공급 창고 X
        supplyWarehouseCode: isBranch ? form.supplyWarehouseCode : null,
      },
      {
        onSuccess: (warehouse) => {
          toast.success(
            `${warehouse.name} (${warehouse.code}) 창고를 등록했습니다.`,
          )
          onClose()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '등록하지 못했습니다. 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title="창고 등록"
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={createWarehouse.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!filled}
            busy={createWarehouse.isPending}
          >
            등록
          </Button>
        </>
      }
    >
      {error && !duplicate && <Notice tone="danger">{error.message}</Notice>}

      {/* 등록 버튼은 footer에 있어서 form 속성으로 이 form과 연결함 */}
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-2 gap-x-4 gap-y-4.5"
      >
        <div className="col-span-2">
          <RadioGroup
            label="유형"
            required
            options={TYPE_OPTIONS}
            value={form.type}
            onChange={(type) => change({ type })}
          />
        </div>
        <FormField
          label="창고 코드"
          required
          help="숫자 3자리, 등록 후 바꿀 수 없습니다."
          message={
            duplicate ? { tone: 'error', text: error.message } : undefined
          }
        >
          <Input
            leading={CODE_PREFIX[form.type]}
            value={form.codeNumber}
            // 숫자가 아닌 글자는 지우고 3자리까지만 받음
            onChange={(event) =>
              change({
                codeNumber: event.target.value
                  .replace(/\D/g, '')
                  .slice(0, CODE_NUMBER_LENGTH),
              })
            }
            inputMode="numeric"
            maxLength={CODE_NUMBER_LENGTH}
            placeholder="011"
            data-autofocus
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
              value={form.supplyWarehouseCode}
              onChange={(supplyWarehouseCode) =>
                change({ supplyWarehouseCode })
              }
              placeholder="선택"
            />
          </FormField>
        )}
        <FormField label="창고명" required className="col-span-2">
          <Input
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
            placeholder="예) 성남 판교지점"
            maxLength={100}
          />
        </FormField>
        <FormField label="주소" required className="col-span-2">
          <Input
            value={form.address}
            onChange={(event) => change({ address: event.target.value })}
            placeholder="예) 경기도 성남시 분당구 판교로"
            maxLength={200}
          />
        </FormField>
      </form>
    </Modal>
  )
}
