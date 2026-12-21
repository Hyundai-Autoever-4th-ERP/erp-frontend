import { toDateTime } from '@/shared/lib/date'
import type { PurchaseOrderDetail } from '../model/types'

type Step = {
  title: string
  /** 처리한 사람 (이름과 사번), 아직이면 비움 */
  who?: string
  /** 처리 시각이나 예정 안내 */
  when: string
  /** 취소 사유처럼 한 줄 더 */
  detail?: string
  state: 'done' | 'todo' | 'cancelled'
}

// 단계 점 색 (완료 파랑, 예정 회색 테두리, 취소 빨강)
const DOT_CLASS: Record<Step['state'], string> = {
  done: 'bg-blue',
  todo: 'border-2 border-ctlLine bg-card',
  cancelled: 'bg-red-fg',
}

// 이름 (사번), 이름이 없는 예전 기록은 사번만
const person = (name: string | null, id: string | null) =>
  id ? (name ? `${name} (${id})` : id) : undefined

/** 상세 응답으로 처리 단계 목록 만들기 (취소되면 취소가 마지막 단계) */
function toSteps(order: PurchaseOrderDetail): Step[] {
  const steps: Step[] = [
    {
      title: '작성',
      who: person(order.createdByName, order.createdBy),
      when: toDateTime(order.createdAt),
      state: 'done',
    },
  ]

  if (order.confirmedAt) {
    steps.push({
      title: '확정, 공급사 전달',
      who: person(order.confirmedByName, order.confirmedBy),
      when: toDateTime(order.confirmedAt),
      state: 'done',
    })
  }

  if (order.status === 'CANCELLED') {
    steps.push({
      title: '취소',
      who: person(order.cancelledByName, order.cancelledBy),
      when: order.cancelledAt ? toDateTime(order.cancelledAt) : '-',
      detail: order.cancelReason ?? undefined,
      state: 'cancelled',
    })
    return steps
  }

  if (!order.confirmedAt) {
    steps.push({ title: '확정', when: '확정 전', state: 'todo' })
  }
  if (order.receivedAt) {
    steps.push({
      title: '입고 완료',
      who: person(order.receivedByName, order.receivedBy),
      when: toDateTime(order.receivedAt),
      state: 'done',
    })
  } else {
    steps.push({
      title: '입고 완료',
      when:
        order.status === 'RECEIVING'
          ? '입고 처리 중 (재고 반영 확인 전)'
          : `납기 ${order.expectedArrival}`,
      state: 'todo',
    })
  }
  return steps
}

/**
 * 처리 이력: 작성, 확정, 입고 단계를 세로 줄로 보여 줌
 * - 지난 단계는 누가 언제 했는지, 남은 단계는 회색으로 예정만
 */
export function PurchaseOrderHistory({
  order,
}: {
  order: PurchaseOrderDetail
}) {
  const steps = toSteps(order)

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-3">
          {/* 점과 다음 단계로 이어지는 선 */}
          <div className="flex w-3 flex-col items-center">
            <span
              className={`mt-1 size-2.5 shrink-0 rounded-pill ${DOT_CLASS[step.state]}`}
            />
            {index < steps.length - 1 && (
              <span className="my-1 w-px flex-1 bg-line" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-0.5 pb-4">
            <span
              className={`text-body-strong ${
                step.state === 'todo'
                  ? 'text-sub'
                  : step.state === 'cancelled'
                    ? 'text-red-fg'
                    : 'text-ink'
              }`}
            >
              {step.title}
            </span>
            <span className="text-caption text-sub tabular-nums">
              {step.who ? `${step.who}, ${step.when}` : step.when}
            </span>
            {step.detail && (
              <span className="text-caption break-keep text-text">
                사유: {step.detail}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
