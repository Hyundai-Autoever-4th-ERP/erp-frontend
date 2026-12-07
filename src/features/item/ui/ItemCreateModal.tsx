import { useId, useState, type FormEvent } from 'react'
import { ITEM_CATEGORIES } from '../model/categories'
import { ITEM_UNITS } from '../model/units'
import { ApiError } from '@/shared/api/client'
import { useCreateItem } from '../api/items'
import { toast } from '@/shared/ui/toast/toastStore'
import { Notice } from '@/shared/ui/notice/Notice'
import { Modal } from '@/shared/ui/modal/Modal'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Select } from '@/shared/ui/select/Select'
import { NumberInput } from '@/shared/ui/input/NumberInput'
import { Checkbox } from '@/shared/ui/checkbox/Checkbox'
import { Button } from '@/shared/ui/button/Button'

// 기존 SKU 모양에 맞춰 영문 대문자, 숫자, 하이픈만 허용
const SKU_PATTERN = /^[A-Z0-9-]+$/

const CATEGORY_OPTIONS = ITEM_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}))

const UNIT_OPTIONS = ITEM_UNITS.map((unit) => ({ value: unit, label: unit }))

// 숫자 칸은 비어 있으면 undefined
type FormValues = {
  sku: string
  name: string
  category: string
  unit: string
  safetyStock?: number
  unitPrice?: number
}

const EMPTY_FORM: FormValues = { sku: '', name: '', category: '', unit: '' }

type ItemCreateModalProps = {
  onClose: () => void
}

/**
 * IM-02 부품 등록 모달
 * - 화면에서 열 때만 그려서 닫으면 입력값 지워짐
 * - 필수 칸 모두 채워야 등록 모달 오픈
 * - 같은 SKU 이미 있을 경우 SKU 칸 아래 오류 보여줌
 */
export function ItemCreateModal({ onClose }: ItemCreateModalProps) {
  const formId = useId()
  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  // 계속 등록할 때 올려서 form을 새로 그림 -> SKU칸 autoFocus가 다시 동작
  const [round, setRound] = useState(0)
  const [keepOpen, setKeepOpen] = useState(false)
  const [error, setError] = useState<ApiError>()
  const createItem = useCreateItem()

  // 입력 고치면 지난 등록 오류는 지움
  const change = (patch: Partial<FormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const skuInvalid = form.sku !== '' && !SKU_PATTERN.test(form.sku)
  const duplicate = error?.code === 'DUPLICATE_SKU'
  const filled =
    form.sku !== '' &&
    form.name.trim() !== '' &&
    form.category !== '' &&
    form.unit !== '' &&
    form.safetyStock !== undefined &&
    form.unitPrice !== undefined

  // 등록 중에는 닫지 않음 (요청 결과 놓치지 않게)
  const close = () => {
    if (!createItem.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { sku, name, category, unit, safetyStock, unitPrice } = form
    if (!filled || skuInvalid || createItem.isPending) return
    if (safetyStock === undefined || unitPrice === undefined) return

    createItem.mutate(
      { sku, name: name.trim(), category, unit, safetyStock, unitPrice },
      {
        onSuccess: (item) => {
          toast.success(`${item.name} (${item.sku}) 부품을 등록했습니다.`)
          if (!keepOpen) {
            onClose()
            return
          }
          // 계속 등록: 칸을 비우고 SKU 칸으로 커서 옮김
          setForm(EMPTY_FORM)
          setRound((prev) => prev + 1)
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '등록하지 못했습니다, 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title="부품 등록"
      width={600}
      footer={
        <>
          <Button onClick={close} disabled={createItem.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!filled || skuInvalid}
            busy={createItem.isPending}
          >
            등록
          </Button>
        </>
      }
    >
      {error && !duplicate && <Notice tone="danger">{error.message}</Notice>}
      {/* 등록 버튼은 footer에 있어서 form 속성으로 이 form과 연결함 */}
      <form
        key={round}
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-2 gap-x-4 gap-y-4.5"
      >
        <FormField
          label="SKU"
          required
          help="등록 후에는 바꿀 수 없습니다."
          message={
            skuInvalid
              ? {
                  tone: 'error',
                  text: '영문 대문자, 숫자, 하이픈(-)만 입력할 수 있습니다.',
                }
              : duplicate
                ? { tone: 'error', text: error.message }
                : undefined
          }
        >
          <Input
            value={form.sku}
            // 소문자로 입력해도 대문자로 바꿔서 받음
            onChange={(event) =>
              change({ sku: event.target.value.toUpperCase() })
            }
            placeholder="예) BRK-PAD-FR-002"
            // 처음 열 때는 Modal이 data-autofocus 칸에 커서를 둠
            // 계속 등록으로 form을 새로 그릴 때는 autoFocus가 커서를 둠
            data-autofocus
            autoFocus
          />
        </FormField>
        <FormField label="부품명" required>
          <Input
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
            placeholder="예) 브레이크 패드 (전륜, 대형)"
            maxLength={100}
          />
        </FormField>
        <FormField label="분류" required>
          <Select
            options={CATEGORY_OPTIONS}
            value={form.category}
            onChange={(category) => change({ category })}
            placeholder="선택"
          />
        </FormField>
        <FormField label="단위" required>
          <Select
            options={UNIT_OPTIONS}
            value={form.unit}
            onChange={(unit) => change({ unit })}
            placeholder="선택"
          />
        </FormField>
        <FormField
          label="안전재고 (기본)"
          required
          help="재고 부족을 판단하는 기준 수량"
        >
          <NumberInput
            value={form.safetyStock}
            onChange={(safetyStock) => change({ safetyStock })}
            suffix={
              form.unit && (
                <span className="text-body text-sub">{form.unit}</span>
              )
            }
          />
        </FormField>
        <FormField
          label="현재 단가"
          required
          help="구매 주문과 발주 요청에 쓰는 기준 단가"
        >
          <NumberInput
            value={form.unitPrice}
            onChange={(unitPrice) => change({ unitPrice })}
            suffix={<span className="text-body text-sub">원</span>}
          />
        </FormField>
      </form>

      <div className="flex flex-col gap-2">
        <Checkbox checked={keepOpen} onChange={setKeepOpen}>
          등록 후 계속 등록
        </Checkbox>
        <p className="text-caption text-sub">
          필수 항목(*)을 모두 입력하면 등록할 수 있습니다.
        </p>
      </div>
    </Modal>
  )
}
