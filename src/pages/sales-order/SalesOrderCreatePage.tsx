// SO-05 발주 요청 등록 (BRANCH_MANAGER, BRANCH_STAFF)

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { useCreateSalesOrder } from '@/features/sales/api/salesOrders'
import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { useLeaveGuard } from '@/shared/lib/useLeaveGuard'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { toast } from '@/shared/ui/toast/toastStore'
import {
  EMPTY_SALES_ORDER_FORM,
  summarize,
  toInput,
  type SalesOrderFormValues,
} from './salesOrderDraft'
import { SalesOrderForm } from './SalesOrderForm'

const LIST_PATH = '/sales-orders'

export function SalesOrderCreatePage() {
  const navigate = useNavigate()
  const tenancyCode = useSessionStore((state) => state.user?.tenancyCode ?? '')
  const { data: warehouses = [] } = useWarehouses()
  const [values, setValues] = useState<SalesOrderFormValues>(
    EMPTY_SALES_ORDER_FORM,
  )
  // 저장을 한 번 눌렀으면 빈 필수 칸을 빨갛게
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()
  // 요청 제출 확인 모달
  const [confirming, setConfirming] = useState(false)
  const createSalesOrder = useCreateSalesOrder()
  const { totalAmount, urgentCount, lineSummary, valid } = summarize(values)

  // 지점 창고 = 요청 지점이자 수신 창고 (지점 코드와 창고 코드가 같음)
  const warehouse = warehouses.find((item) => item.code === tenancyCode)
  const warehouseLabel = warehouse
    ? `${warehouse.name} (${warehouse.code})`
    : tenancyCode

  // 입력이 있으면 떠날 때 확인 (저장에 성공해서 이동할 때는 막지 않음)
  const dirty =
    values.lines.length > 0 ||
    values.requestedDeliveryDate !== '' ||
    values.note.trim() !== ''
  const { blocker, allowLeave } = useLeaveGuard(dirty)

  // 입력을 고치면 지난 저장 오류는 지움
  const changeValues = (next: SalesOrderFormValues) => {
    setValues(next)
    setError(undefined)
  }

  const save = (draft: boolean) => {
    if (createSalesOrder.isPending) return
    createSalesOrder.mutate(
      { input: toInput(values), draft },
      {
        onSuccess: (order) => {
          toast.success(
            draft
              ? `${order.soNumber} 발주 요청을 임시저장했습니다. 목록에서 작성 중으로 보입니다.`
              : `${order.soNumber} 발주 요청을 제출했습니다. 본사 검토를 기다립니다.`,
          )
          allowLeave()
          navigate(LIST_PATH)
        },
        onError: (err) => {
          setConfirming(false)
          const status = err instanceof ApiError ? err.status : undefined
          if (status === 403) {
            toast.danger('발주 요청을 작성할 권한이 없습니다.')
            return
          }
          // 5xx, 연결 실패: 입력은 그대로 두고 다시 시도
          if (status === undefined || status >= 500) {
            toast.danger(
              '일시적인 오류로 저장하지 못했습니다. 잠시 후 다시 시도하세요.',
            )
            return
          }
          // 400 검증 실패, 409 거래 중단 부품 등: 서버 안내를 위에 보여 줌
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }

  // 임시저장과 요청 제출 모두 같은 검사 (서버도 같은 규칙)
  const tryOpen = (draft: boolean) => {
    setSubmitted(true)
    setError(undefined)
    if (!valid) return
    if (draft) save(true)
    else setConfirming(true)
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: '발주요청(SO)', to: LIST_PATH },
          { label: '발주 요청 등록' },
        ]}
      />
      <PageHeader
        title="발주 요청 등록"
        description="임시저장하면 작성 중으로 남고, 요청 제출하면 본사가 검토합니다."
      />

      {error && <Notice tone="danger">{error}</Notice>}

      <SalesOrderForm
        values={values}
        onChange={changeValues}
        warehouseCode={tenancyCode}
        warehouseLabel={warehouseLabel}
        submitted={submitted}
      />
      <div className="flex items-center justify-end gap-2">
        {submitted && !valid && (
          <span className="mr-auto text-caption text-red-fg">
            빨간 칸을 확인하세요. 도착 희망일과 1개 이상의 품목, 1 이상의 수량이
            필요합니다.
          </span>
        )}
        <Button
          onClick={() => navigate(LIST_PATH)}
          disabled={createSalesOrder.isPending}
        >
          취소
        </Button>
        <Button
          onClick={() => tryOpen(true)}
          busy={createSalesOrder.isPending && !confirming}
          disabled={createSalesOrder.isPending}
        >
          임시저장
        </Button>
        <Button
          variant="primary"
          icon="check"
          onClick={() => tryOpen(false)}
          disabled={createSalesOrder.isPending}
        >
          요청 제출
        </Button>
      </div>

      {confirming && (
        <Modal
          open
          onClose={() => !createSalesOrder.isPending && setConfirming(false)}
          title="발주 요청을 제출할까요?"
          description="제출하면 본사가 검토합니다. 제출한 뒤에는 고칠 수 없고, 승인 전까지 취소만 할 수 있습니다."
          width={480}
          footer={
            <>
              <Button
                onClick={() => setConfirming(false)}
                disabled={createSalesOrder.isPending}
              >
                계속 작성
              </Button>
              <Button
                variant="primary"
                onClick={() => save(false)}
                busy={createSalesOrder.isPending}
              >
                요청 제출
              </Button>
            </>
          }
        >
          <KeyValue
            items={[
              { label: '요청 지점', value: warehouseLabel },
              { label: '도착 희망일', value: values.requestedDeliveryDate },
              { label: '품목', value: lineSummary },
              {
                label: '긴급 품목',
                value:
                  urgentCount > 0 ? (
                    <span className="text-red-fg">{urgentCount}건</span>
                  ) : (
                    '없음'
                  ),
              },
              { label: '예상 금액', value: `${formatNumber(totalAmount)}원` },
            ]}
          />
        </Modal>
      )}

      {/* 입력이 있는 채로 다른 화면으로 가려 할 때 */}
      {blocker.state === 'blocked' && (
        <Modal
          open
          onClose={() => blocker.reset()}
          title="작성 중인 내용이 사라집니다"
          description="저장하지 않고 나가면 입력한 내용이 사라집니다. 나중에 이어서 쓰려면 임시저장하세요."
          width={440}
          footer={
            <>
              <Button onClick={() => blocker.reset()}>계속 작성</Button>
              <Button variant="danger" onClick={() => blocker.proceed()}>
                나가기
              </Button>
            </>
          }
        />
      )}
    </>
  )
}
