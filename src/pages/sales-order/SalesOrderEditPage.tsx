// SO-05 임시저장한 발주 요청 이어서 작성 (지점 사용자, 자기 지점의 작성 중 요청서만)

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import {
  useSalesOrder,
  useSubmitSalesOrder,
  useUpdateSalesOrderDraft,
} from '@/features/sales/api/salesOrders'
import { SO_STATUS } from '@/features/sales/model/labels'
import { canWriteSalesOrders } from '@/features/sales/model/permissions'
import type { SalesOrderDetail } from '@/features/sales/model/types'
import { ApiError } from '@/shared/api/client'
import { today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { useLeaveGuard } from '@/shared/lib/useLeaveGuard'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { toast } from '@/shared/ui/toast/toastStore'
import {
  fromDetail,
  summarize,
  toChanges,
  type SalesOrderFormValues,
} from './salesOrderDraft'
import { SalesOrderForm } from './SalesOrderForm'

// 다른 직원이 먼저 고쳤거나 이미 제출, 취소된 경우 (입력값을 다시 보내지 않고 상세에서 최신 내용을 보게 함)
const CONFLICT_CODES = ['CONCURRENT_MODIFICATION', 'SALES_ORDER_INVALID_STATUS']
const CONFLICT_MESSAGE =
  '다른 직원이 먼저 요청서를 고쳤거나 이미 제출, 취소됐습니다. 최신 내용을 확인하세요.'

export function SalesOrderEditPage() {
  const { id: soNumber = '' } = useParams()
  const navigate = useNavigate()
  const detailPath = `/sales-orders/${encodeURIComponent(soNumber)}`
  const role = useSessionStore((state) => state.user?.role)
  const { data: order, isPending, error, refetch } = useSalesOrder(soNumber)

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: '발주요청(SO)', to: '/sales-orders' },
        { label: soNumber, to: detailPath },
        { label: '이어서 작성' },
      ]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={`${soNumber} 이어서 작성`} />
        <StateView title="발주 요청을 불러오는 중입니다." />
      </>
    )
  }

  if (error || !order) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <>
        {breadcrumb}
        <StateView
          icon={notFound ? 'inbox' : 'alert'}
          tone={notFound ? 'neutral' : 'red'}
          title={
            notFound
              ? '발주 요청을 찾을 수 없습니다'
              : '발주 요청을 불러오지 못했습니다'
          }
          description={
            notFound
              ? `${soNumber} 발주 요청이 없습니다. 번호를 확인하세요.`
              : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate('/sales-orders')}>
                목록으로
              </Button>
            </>
          }
        />
      </>
    )
  }

  // 작성 중이 아니면 고칠 수 없음 (주소로 들어온 경우 등)
  if (!canWriteSalesOrders(role) || order.status !== 'DRAFT') {
    return (
      <>
        {breadcrumb}
        <StateView
          icon="ban"
          title="작성 중인 요청서만 이어서 작성할 수 있습니다"
          description={`지금 상태가 "${SO_STATUS[order.status].label}"입니다. 제출한 요청서는 고칠 수 없고, 승인 전까지 취소만 할 수 있습니다.`}
          actions={<Button onClick={() => navigate(detailPath)}>상세로</Button>}
        />
      </>
    )
  }

  return (
    <>
      {breadcrumb}
      {/* 불러온 값으로 입력 영역을 한 번만 채우려고 따로 그림 */}
      <EditForm
        key={order.soNumber}
        order={order}
        initial={fromDetail(order)}
      />
    </>
  )
}

function EditForm({
  order,
  initial,
}: {
  order: SalesOrderDetail
  initial: SalesOrderFormValues
}) {
  const navigate = useNavigate()
  const detailPath = `/sales-orders/${encodeURIComponent(order.soNumber)}`
  const { data: warehouses = [] } = useWarehouses()
  const [values, setValues] = useState(initial)
  // 화면을 연 시점의 version (상세를 다시 불러와도 바꾸지 않아야 그 사이 다른 직원의 수정을 서버가 알아챔)
  const [version] = useState(order.version)
  // 저장을 한 번 눌렀으면 빈 필수 칸을 빨갛게
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()
  // 제출 확인 모달
  const [confirming, setConfirming] = useState(false)
  const updateDraft = useUpdateSalesOrderDraft()
  const submitSalesOrder = useSubmitSalesOrder()
  const busy = updateDraft.isPending || submitSalesOrder.isPending
  const { totalAmount, urgentCount, lineSummary, valid } = summarize(values)
  const changes = toChanges(initial, values)
  const dirty = Object.keys(changes).length > 0
  const { blocker, allowLeave } = useLeaveGuard(dirty)
  // 임시저장해 둔 사이 도착 희망일이 지난 경우
  const datePassed =
    initial.requestedDeliveryDate !== '' &&
    initial.requestedDeliveryDate < today()

  // 요청 지점이자 수신 창고 (요청서의 지점)
  const warehouse = warehouses.find((item) => item.code === order.branchCode)
  const warehouseLabel = warehouse
    ? `${warehouse.name} (${warehouse.code})`
    : order.branchCode

  // 입력을 고치면 지난 저장 오류는 지움
  const changeValues = (next: SalesOrderFormValues) => {
    setValues(next)
    setError(undefined)
  }

  // 저장, 제출 실패 공통 처리
  const fail = (err: unknown, action: string) => {
    setConfirming(false)
    const status = err instanceof ApiError ? err.status : undefined
    if (status === 403) {
      toast.danger('발주 요청을 고칠 권한이 없습니다.')
      return
    }
    if (err instanceof ApiError && CONFLICT_CODES.includes(err.code)) {
      toast.danger(CONFLICT_MESSAGE)
      allowLeave()
      navigate(detailPath)
      return
    }
    if (status === undefined || status >= 500) {
      toast.danger(
        `일시적인 오류로 ${action}하지 못했습니다. 잠시 후 다시 시도하세요.`,
      )
      return
    }
    // 400 날짜, 품목 오류, 409 거래 중단 부품 등: 서버 안내
    setError(err instanceof ApiError ? err.message : undefined)
  }

  // 임시저장: 바뀐 항목만 보내고 상세로
  const save = () => {
    setSubmitted(true)
    setError(undefined)
    if (!valid || !dirty || busy) return
    updateDraft.mutate(
      { soNumber: order.soNumber, version, input: changes },
      {
        onSuccess: () => {
          toast.success(`${order.soNumber} 발주 요청을 임시저장했습니다.`)
          allowLeave()
          navigate(detailPath)
        },
        onError: (err) => fail(err, '저장'),
      },
    )
  }

  const tryOpen = () => {
    setSubmitted(true)
    setError(undefined)
    if (valid) setConfirming(true)
  }

  // 제출: 바뀐 항목이 있으면 먼저 저장하고, 저장한 버전으로 제출
  const submit = async () => {
    if (busy) return
    let nextVersion = version
    if (dirty) {
      try {
        const saved = await updateDraft.mutateAsync({
          soNumber: order.soNumber,
          version,
          input: changes,
        })
        nextVersion = saved.version
      } catch (err) {
        fail(err, '저장')
        return
      }
    }
    try {
      const requested = await submitSalesOrder.mutateAsync({
        soNumber: order.soNumber,
        version: nextVersion,
      })
      toast.success(
        `${requested.soNumber} 발주 요청을 제출했습니다. 본사 검토를 기다립니다.`,
      )
      allowLeave()
      navigate(detailPath)
    } catch (err) {
      // 저장은 됐는데 제출만 실패하면 화면의 version이 맞지 않아 상세에서 다시 하게 함
      if (dirty) {
        setConfirming(false)
        toast.danger(
          `고친 내용은 임시저장했지만 제출하지 못했습니다. ${err instanceof ApiError ? err.message : '상세에서 다시 제출하세요.'}`,
        )
        allowLeave()
        navigate(detailPath)
        return
      }
      fail(err, '제출')
    }
  }

  return (
    <>
      <PageHeader
        title={`${order.soNumber} 이어서 작성`}
        description="임시저장한 요청서를 고쳐 저장하거나 제출합니다. 원래 있던 품목은 처음 저장한 단가가 유지됩니다."
      />

      {datePassed && (
        <Notice tone="warn" title="도착 희망일이 지났습니다">
          임시저장한 도착 희망일({initial.requestedDeliveryDate})이 지나서
          이대로는 제출할 수 없습니다. 오늘 이후 날짜로 고친 뒤 제출하세요.
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <SalesOrderForm
        values={values}
        onChange={changeValues}
        warehouseCode={order.branchCode}
        warehouseLabel={warehouseLabel}
        submitted={submitted || datePassed}
      />

      <div className="flex items-center justify-end gap-2">
        {submitted && !valid && (
          <span className="mr-auto text-caption text-red-fg">
            빨간 칸을 확인하세요. 도착 희망일과 1개 이상의 품목, 1 이상의 수량이
            필요합니다.
          </span>
        )}
        <Button onClick={() => navigate(detailPath)} disabled={busy}>
          취소
        </Button>
        <Button
          onClick={save}
          disabled={!dirty || busy}
          busy={updateDraft.isPending && !confirming}
        >
          임시저장
        </Button>
        <Button
          variant="primary"
          icon="check"
          onClick={tryOpen}
          disabled={busy}
        >
          {dirty ? '저장하고 제출' : '요청 제출'}
        </Button>
      </div>

      {confirming && (
        <Modal
          open
          onClose={() => !busy && setConfirming(false)}
          title="발주 요청을 제출할까요?"
          description="제출하면 본사가 검토합니다. 제출한 뒤에는 고칠 수 없고, 승인 전까지 취소만 할 수 있습니다."
          width={480}
          footer={
            <>
              <Button onClick={() => setConfirming(false)} disabled={busy}>
                계속 작성
              </Button>
              <Button
                variant="primary"
                onClick={() => void submit()}
                busy={busy}
              >
                {dirty ? '저장하고 제출' : '요청 제출'}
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

      {/* 고친 내용이 있는 채로 다른 화면으로 가려 할 때 */}
      {blocker.state === 'blocked' && (
        <Modal
          open
          onClose={() => blocker.reset()}
          title="고친 내용이 사라집니다"
          description="저장하지 않고 나가면 고친 내용이 사라집니다. 이어서 고치려면 임시저장하세요."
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
