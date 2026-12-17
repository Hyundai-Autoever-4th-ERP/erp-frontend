import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { NumberInput } from '@/shared/ui/input/NumberInput'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { RadioGroup } from '@/shared/ui/radio-group/RadioGroup'
import { Select } from '@/shared/ui/select/Select'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { useAdjustStock } from '../api/adjustments'
import { useItemStock } from '../api/stocks'
import { useWarehouses } from '../api/warehouses'
import { ADJUSTMENT_REASON_LABEL, ADJUSTMENT_TYPE_LABEL } from '../model/labels'
import type { AdjustmentReason, AdjustmentType } from '../model/types'

// 수량 최대값 (서버도 넘으면 400)
const MAX_QUANTITY = 1_000_000
const MAX_MEMO = 500
// 수량 칸 옆 빠른 더하기 버튼
const QUICK_STEPS = [1, 10, 50, 100]

const TYPE_OPTIONS = (['INCREASE', 'DECREASE', 'STOCKTAKE'] as const).map(
  (value) => ({ value, label: ADJUSTMENT_TYPE_LABEL[value] }),
)

const REASON_OPTIONS = (
  Object.keys(ADJUSTMENT_REASON_LABEL) as AdjustmentReason[]
).map((value) => ({ value, label: ADJUSTMENT_REASON_LABEL[value] }))

/** 조정할 부품 (이름이 없는 부품은 null) */
export type AdjustTarget = { sku: string; name: string | null }

type FormValues = {
  item?: AdjustTarget
  warehouseCode: string
  type: AdjustmentType
  quantity?: number
  reason: AdjustmentReason | ''
  memo: string
}

/** 요청 키: 브라우저가 https나 localhost가 아니면 randomUUID가 없어서 직접 만듦 */
function newRequestKey() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  )
}

type StockAdjustModalProps = {
  /** 상세 패널에서 열면 부품과 창고를 채워 둠, 상단 버튼으로 열면 비움 */
  initial?: { item: AdjustTarget; warehouseCode?: string }
  /**
   * 부품 검색 상자 자리 (부품 도메인의 검색 상자를 화면이 넣어 줌)
   * - 고르면 onPick으로 부품을 알려 줌
   */
  renderItemPicker: (onPick: (item: AdjustTarget) => void) => ReactNode
  onClose: () => void
}

/**
 * IV-02 재고 조정 모달 (ADMIN, HQ_MANAGER)
 * - 증가, 감소, 실사 보정 3가지, 저장하면 바로 재고가 바뀌고 이력에 남음
 * - 현재 재고는 부품 상세 API의 창고별 재고에서 찾음 (없던 조합이면 0, 새로 추가)
 * - 화면에 보인 현재 재고를 함께 보내서, 그 사이 다른 사용자가 바꿨으면 409로 막힘
 * - 입력이 있는 채로 닫으면 버릴지 한 번 물음
 */
export function StockAdjustModal({
  initial,
  renderItemPicker,
  onClose,
}: StockAdjustModalProps) {
  const formId = useId()
  const { data: warehouses = [] } = useWarehouses()
  // 활성 창고만, 본사 창고 먼저 (같은 유형은 코드 순)
  const activeWarehouses = warehouses
    .filter((warehouse) => warehouse.active)
    .sort(
      (a, b) =>
        Number(a.type !== 'HQ') - Number(b.type !== 'HQ') ||
        a.code.localeCompare(b.code),
    )
  // 채워 둔 창고가 비활성이면 비워 둠 (선택지에 없음), 처음 열 때 한 번만 정함
  const [initialWarehouse] = useState(() =>
    initial?.warehouseCode &&
    !warehouses.some(
      (item) => item.code === initial.warehouseCode && !item.active,
    )
      ? initial.warehouseCode
      : '',
  )

  const [values, setValues] = useState<FormValues>({
    item: initial?.item,
    warehouseCode: initialWarehouse,
    type: 'INCREASE',
    reason: '',
    memo: '',
  })
  // 저장을 한 번 눌렀으면 빈 필수 칸을 빨갛게 보여 줌
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()
  // 다른 사용자가 먼저 조정해서 현재 재고를 다시 불러온 경우
  const [conflict, setConflict] = useState(false)
  const [askDiscard, setAskDiscard] = useState(false)
  // 요청 키: 저장을 처음 누를 때 만들고, 서버에 반영되지 않은 것이 확실할 때(400, 409)만 버림
  const requestKey = useRef<string>(undefined)
  const adjustStock = useAdjustStock()

  const itemStock = useItemStock(values.item?.sku)
  const notFound =
    itemStock.error instanceof ApiError && itemStock.error.status === 404
  const warehouseStock = itemStock.data?.warehouses.find(
    (item) => item.warehouseCode === values.warehouseCode,
  )
  const ready =
    values.item !== undefined &&
    values.warehouseCode !== '' &&
    (itemStock.isSuccess || notFound)
  // 현재 재고 (재고가 없던 부품, 창고 조합이면 0)
  const current = ready ? (warehouseStock?.currentStock ?? 0) : undefined
  const reserved = warehouseStock?.reservedStock ?? 0

  const quantity = values.quantity
  const expected =
    current === undefined || quantity === undefined
      ? undefined
      : values.type === 'INCREASE'
        ? current + quantity
        : values.type === 'DECREASE'
          ? current - quantity
          : quantity

  // 수량 칸 아래 오류 (입력하면 바로 보임)
  const quantityError =
    quantity === undefined
      ? submitted
        ? '수량을 입력하세요.'
        : undefined
      : quantity > MAX_QUANTITY
        ? `한 번에 ${formatNumber(MAX_QUANTITY)}개까지 조정할 수 있습니다.`
        : values.type !== 'STOCKTAKE' && quantity < 1
          ? '1 이상 입력하세요.'
          : undefined
  // 조정 후 재고 오류 (음수, 예약보다 적음, 실사 결과가 지금과 같음)
  const expectedError =
    expected === undefined || quantityError
      ? undefined
      : expected < 0
        ? '조정 후 재고가 0보다 적어질 수 없습니다.'
        : expected < reserved
          ? `주문에 예약된 ${formatNumber(reserved)}개보다 적게 만들 수 없습니다.`
          : values.type === 'STOCKTAKE' && expected === current
            ? '현재 재고와 같아서 바꿀 것이 없습니다.'
            : undefined

  const memoRequired = values.reason === 'OTHER'
  const memoMissing = memoRequired && values.memo.trim() === ''
  const valid =
    ready &&
    quantity !== undefined &&
    !quantityError &&
    !expectedError &&
    values.reason !== '' &&
    !memoMissing

  const dirty =
    values.item?.sku !== initial?.item.sku ||
    values.warehouseCode !== initialWarehouse ||
    values.type !== 'INCREASE' ||
    values.quantity !== undefined ||
    values.reason !== '' ||
    values.memo.trim() !== ''

  const change = (patch: Partial<FormValues>) => {
    setValues((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  // 부품이나 창고를 바꾸면 충돌 안내는 지움 (새로 불러온 현재 재고 기준)
  const changeTarget = (patch: Partial<FormValues>) => {
    change(patch)
    setConflict(false)
  }

  // 저장 중에는 닫지 않음 (결과를 놓치지 않게), 입력이 있으면 버릴지 물음
  const close = () => {
    if (adjustStock.isPending) return
    if (dirty) setAskDiscard(true)
    else onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (!valid || adjustStock.isPending) return
    if (!values.item || values.reason === '' || quantity === undefined) return
    if (current === undefined) return

    requestKey.current ??= newRequestKey()
    const item = values.item
    const warehouseName =
      activeWarehouses.find((w) => w.code === values.warehouseCode)?.name ??
      values.warehouseCode

    adjustStock.mutate(
      {
        idempotencyKey: requestKey.current,
        warehouseCode: values.warehouseCode,
        sku: item.sku,
        type: values.type,
        quantity,
        expectedCurrentStock: current,
        reason: values.reason,
        memo: values.memo.trim() || undefined,
      },
      {
        onSuccess: (result) => {
          toast.success(
            `재고 조정 완료: ${item.name ?? item.sku}, ${warehouseName} ${formatNumber(result.previousStock)} → ${formatNumber(result.currentStock)}`,
          )
          onClose()
        },
        onError: (err) => {
          const status = err instanceof ApiError ? err.status : undefined
          // 400, 409는 서버가 반영하지 않은 것이 확실하므로 다음 저장은 새 요청 키로
          if (status === 400 || status === 409) requestKey.current = undefined

          if (status === 403) {
            toast.danger('재고를 조정할 권한이 없습니다.')
            onClose()
            return
          }
          if (err instanceof ApiError && err.code === 'STOCK_CHANGED') {
            setConflict(true)
            void itemStock.refetch()
            return
          }
          if (
            err instanceof ApiError &&
            err.code === 'ADJUSTMENT_KEY_CONFLICT'
          ) {
            setError(
              '앞서 보낸 저장 요청이 이미 처리되었을 수 있습니다. 현재 재고를 확인한 뒤 다시 저장하세요.',
            )
            void itemStock.refetch()
            return
          }
          if (status === 400 && err instanceof ApiError) {
            setError(err.message)
            return
          }
          // 5xx, 연결 실패: 같은 요청 키로 다시 저장할 수 있게 버튼만 다시 켬
          toast.danger('일시적인 오류로 저장하지 못했습니다. 다시 시도하세요.')
        },
      },
    )
  }

  const quantityLabel = values.type === 'STOCKTAKE' ? '최종 수량' : '조정 수량'

  return (
    <>
      <Modal
        open
        onClose={close}
        title="재고 조정"
        width={560}
        footer={
          <>
            <Button onClick={close} disabled={adjustStock.isPending}>
              취소
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              icon="check"
              busy={adjustStock.isPending}
            >
              조정 저장
            </Button>
          </>
        }
      >
        {error && <Notice tone="danger">{error}</Notice>}
        {conflict && (
          <Notice tone="warn">
            다른 사용자가 먼저 조정했습니다. 바뀐 현재 재고를 확인하고 다시
            저장하세요.
          </Notice>
        )}

        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          <FormField
            label="부품"
            required
            message={
              submitted && !values.item
                ? { tone: 'error', text: '부품을 선택하세요.' }
                : undefined
            }
          >
            {values.item ? (
              <div className="flex items-center gap-3 rounded-ctl border border-line bg-fog px-3 py-2">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body text-ink">
                    {values.item.name ?? '이름 없는 부품'}
                  </span>
                  <span className="text-caption text-sub">
                    {values.item.sku}
                  </span>
                </div>
                <Button
                  variant="link"
                  size="sm"
                  disabled={adjustStock.isPending}
                  onClick={() => changeTarget({ item: undefined })}
                >
                  변경
                </Button>
              </div>
            ) : (
              <div
                className={
                  submitted ? 'rounded-ctl outline-1 outline-red-fg' : undefined
                }
              >
                {renderItemPicker((item) => changeTarget({ item }))}
              </div>
            )}
          </FormField>

          <FormField
            label="창고"
            required
            message={
              submitted && values.warehouseCode === ''
                ? { tone: 'error', text: '창고를 선택하세요.' }
                : undefined
            }
          >
            <Select
              options={activeWarehouses.map((warehouse) => ({
                value: warehouse.code,
                label: `${warehouse.name} (${warehouse.code})`,
              }))}
              value={values.warehouseCode}
              onChange={(warehouseCode) => changeTarget({ warehouseCode })}
              placeholder="선택"
            />
          </FormField>

          <StockLine label="현재 재고">
            {!values.item || values.warehouseCode === '' ? (
              <span className="text-ter">부품과 창고를 고르면 표시됩니다</span>
            ) : itemStock.isPending ? (
              <span className="text-sub">불러오는 중</span>
            ) : itemStock.isError && !notFound ? (
              <span className="flex items-center gap-2 text-red-fg">
                불러오지 못했습니다
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => itemStock.refetch()}
                >
                  다시 시도
                </Button>
              </span>
            ) : (
              <span className="text-ink tabular-nums">
                {formatNumber(current ?? 0)}
                {!warehouseStock && (
                  <span className="ml-1.5 text-caption text-sub">
                    (재고 없음, 새로 추가)
                  </span>
                )}
                {reserved > 0 && (
                  <span className="ml-1.5 text-caption text-sub">
                    (예약 {formatNumber(reserved)})
                  </span>
                )}
              </span>
            )}
          </StockLine>

          <RadioGroup
            label="조정 유형"
            required
            options={TYPE_OPTIONS}
            value={values.type}
            onChange={(type) => change({ type })}
          />

          <FormField
            label={quantityLabel}
            required
            help={
              values.type === 'STOCKTAKE'
                ? '실제로 센 수량을 입력합니다. 0이면 재고를 모두 없앱니다.'
                : undefined
            }
            message={
              quantityError ? { tone: 'error', text: quantityError } : undefined
            }
          >
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <NumberInput
                  value={quantity}
                  onChange={(next) => change({ quantity: next })}
                />
              </div>
              <div className="flex shrink-0 overflow-hidden rounded-ctl border border-line">
                {QUICK_STEPS.map((step) => (
                  <button
                    key={step}
                    type="button"
                    aria-label={`${quantityLabel} ${step} 더하기`}
                    onClick={() =>
                      change({
                        quantity: Math.min(
                          (quantity ?? 0) + step,
                          MAX_QUANTITY,
                        ),
                      })
                    }
                    className="border-l border-line px-2.5 text-caption text-sub first:border-l-0 hover:bg-fog hover:text-ink"
                  >
                    +{step}
                  </button>
                ))}
              </div>
            </div>
          </FormField>

          <StockLine
            label="조정 후 예상 재고"
            tone={expectedError ? 'red' : undefined}
          >
            {expected === undefined || quantityError ? (
              <span className="text-ter">-</span>
            ) : (
              <span
                className={`tabular-nums ${expectedError ? 'text-red-fg' : 'text-ink'}`}
              >
                {formatNumber(expected)}
                {current !== undefined && expected !== current && (
                  <span className="ml-1.5 text-caption text-sub">
                    ({expected > current ? '+' : ''}
                    {formatNumber(expected - current)})
                  </span>
                )}
              </span>
            )}
          </StockLine>
          {expectedError && (
            <p className="-mt-2 text-caption text-red-fg">{expectedError}</p>
          )}

          <FormField
            label="사유"
            required
            message={
              submitted && values.reason === ''
                ? { tone: 'error', text: '사유를 선택하세요.' }
                : undefined
            }
          >
            <Select
              options={REASON_OPTIONS}
              value={values.reason}
              onChange={(reason) => change({ reason })}
              placeholder="선택"
            />
          </FormField>

          <FormField
            label="메모"
            required={memoRequired}
            message={
              submitted && memoMissing
                ? { tone: 'error', text: '사유가 기타이면 메모를 입력하세요.' }
                : undefined
            }
          >
            <Textarea
              value={values.memo}
              onChange={(event) => change({ memo: event.target.value })}
              maxLength={MAX_MEMO}
              rows={2}
              placeholder="조정 배경, 근거, 전표 번호 등"
            />
          </FormField>

          <p className="text-caption text-sub">
            조정은 바로 반영되고 재고 이력에 남습니다. 잘못 조정했다면 반대
            방향으로 다시 조정하세요.
          </p>
        </form>
      </Modal>

      {/* 조정 모달 안이 아니라 옆에 둬서 Esc가 이 확인 모달만 닫게 함 */}
      {askDiscard && (
        <Modal
          open
          onClose={() => setAskDiscard(false)}
          title="입력한 내용을 버릴까요?"
          description="저장하지 않은 조정 내용은 사라집니다."
          width={420}
          footer={
            <>
              <Button onClick={() => setAskDiscard(false)}>계속 입력</Button>
              <Button variant="danger" onClick={onClose}>
                버리기
              </Button>
            </>
          }
        />
      )}
    </>
  )
}

// 표시 전용 한 줄 (현재 재고, 조정 후 예상 재고)
function StockLine({
  label,
  tone,
  children,
}: {
  label: string
  tone?: 'red'
  children: ReactNode
}) {
  return (
    <div
      className={`-mt-1 flex items-center justify-between rounded-ctl px-3 py-2 text-body ${tone === 'red' ? 'bg-red-bg' : 'bg-fog'}`}
    >
      <span className="text-sub">{label}</span>
      {children}
    </div>
  )
}
