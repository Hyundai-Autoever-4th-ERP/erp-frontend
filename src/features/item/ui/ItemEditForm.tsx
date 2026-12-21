import { useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { focusFirstInvalid } from '@/shared/lib/focusFirstInvalid'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Modal } from '@/shared/ui/modal/Modal'
import { NumberInput } from '@/shared/ui/input/NumberInput'
import { Notice } from '@/shared/ui/notice/Notice'
import { Select } from '@/shared/ui/select/Select'
import { toast } from '@/shared/ui/toast/toastStore'
import { useUpdateItem } from '../api/items'
import { ITEM_CATEGORIES } from '../model/categories'
import type { Item, UpdateItemInput } from '../model/types'

type FormValues = {
  name: string
  category: string
  safetyStock?: number
  unitPrice?: number
}

/** 처음 값과 비교해 바뀐 항목만 (PATCH는 보낸 항목만 바뀜) */
function toChanges(item: Item, values: FormValues): UpdateItemInput {
  const changes: UpdateItemInput = {}
  if (values.name.trim() !== item.name) changes.name = values.name.trim()
  if (values.category !== item.category) changes.category = values.category
  if (values.safetyStock !== item.safetyStock) {
    changes.safetyStock = values.safetyStock
  }
  if (values.unitPrice !== item.unitPrice) changes.unitPrice = values.unitPrice
  return changes
}

type ItemEditFormProps = {
  item: Item
  /** 저장했거나 취소해서 보기 모드로 돌아갈 때 */
  onDone: () => void
}

/**
 * IM-03 부품 상세의 수정 모드 (기본 정보 카드 자리)
 * - 부품명, 분류, 안전재고(기본), 현재 단가만 수정, SKU와 단위는 못 바꿈
 * - 바뀐 항목만 보내고, 바뀐 것이 없으면 저장 버튼이 꺼짐
 */
export function ItemEditForm({ item, onDone }: ItemEditFormProps) {
  const [values, setValues] = useState<FormValues>({
    name: item.name,
    category: item.category,
    safetyStock: item.safetyStock,
    unitPrice: item.unitPrice,
  })
  const [error, setError] = useState<ApiError>()
  // 저장을 한 번 눌렀으면 빈 칸에 오류 문구
  const [submitted, setSubmitted] = useState(false)
  // 고친 내용이 있는데 취소하면 버릴지 한 번 묻는 모달
  const [askDiscard, setAskDiscard] = useState(false)
  const updateItem = useUpdateItem()

  // 목록에 없는 분류(예전 값)도 지금 값으로 고를 수 있게 남겨 둠
  const categoryOptions = (
    ITEM_CATEGORIES.includes(item.category)
      ? ITEM_CATEGORIES
      : [item.category, ...ITEM_CATEGORIES]
  ).map((category) => ({ value: category, label: category }))

  const change = (patch: Partial<FormValues>) => {
    setValues((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const changes = toChanges(item, values)
  const dirty = Object.keys(changes).length > 0
  // 칸별 오류 (저장을 누른 뒤에 보여 줌)
  const errors = {
    name: values.name.trim() === '' ? '부품명을 입력하세요.' : undefined,
    safetyStock:
      values.safetyStock === undefined ? '안전재고를 입력하세요.' : undefined,
    unitPrice:
      values.unitPrice === undefined ? '현재 단가를 입력하세요.' : undefined,
  }
  const filled = Object.values(errors).every((error) => error === undefined)
  const messageOf = (error: string | undefined) =>
    submitted && error ? { tone: 'error' as const, text: error } : undefined
  const priceChanged = changes.unitPrice !== undefined

  const cancel = () => {
    if (dirty) setAskDiscard(true)
    else onDone()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!dirty || updateItem.isPending) return
    setSubmitted(true)
    if (!filled) {
      focusFirstInvalid(event.currentTarget)
      return
    }
    updateItem.mutate(
      { sku: item.sku, input: changes },
      {
        onSuccess: () => {
          toast.success(`${item.name} (${item.sku}) 부품 정보를 저장했습니다.`)
          onDone()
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
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <FormField label="SKU" help="SKU와 단위는 바꿀 수 없습니다.">
        <Input value={`${item.sku} (단위 ${item.unit})`} disabled />
      </FormField>
      <FormField label="부품명" required message={messageOf(errors.name)}>
        <Input
          value={values.name}
          onChange={(event) => change({ name: event.target.value })}
          maxLength={100}
          data-autofocus
          autoFocus
        />
      </FormField>
      <FormField label="분류" required>
        <Select
          options={categoryOptions}
          value={values.category}
          onChange={(category) => change({ category })}
        />
      </FormField>
      <FormField
        label="안전재고 (기본)"
        required
        message={messageOf(errors.safetyStock)}
      >
        <NumberInput
          value={values.safetyStock}
          onChange={(safetyStock) => change({ safetyStock })}
          suffix={<span className="text-body text-sub">{item.unit}</span>}
        />
      </FormField>
      <FormField
        label="현재 단가"
        required
        help={`지금 단가 ${formatNumber(item.unitPrice)}원`}
        message={messageOf(errors.unitPrice)}
      >
        <NumberInput
          value={values.unitPrice}
          onChange={(unitPrice) => change({ unitPrice })}
          suffix={<span className="text-body text-sub">원</span>}
        />
      </FormField>
      {priceChanged && (
        <Notice>
          단가를 바꾸면 단가 변경 이력에 남습니다. 이미 작성된 구매주문은 작성
          시점 단가를 그대로 씁니다.
        </Notice>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={cancel} disabled={updateItem.isPending}>
          취소
        </Button>
        <Button
          type="submit"
          variant="primary"
          // 고친 게 없으면 저장할 것이 없어서 꺼 둠 (빈 칸은 누르면 오류 문구로 안내)
          disabled={!dirty}
          busy={updateItem.isPending}
        >
          저장
        </Button>
      </div>

      {askDiscard && (
        <Modal
          open
          onClose={() => setAskDiscard(false)}
          title="수정한 내용을 버릴까요?"
          description="저장하지 않은 내용은 사라집니다."
          width={420}
          footer={
            <>
              <Button onClick={() => setAskDiscard(false)}>계속 수정</Button>
              <Button variant="danger" onClick={onDone}>
                버리기
              </Button>
            </>
          }
        />
      )}
    </form>
  )
}
