import { toDateTime } from '@/shared/lib/date'
import { ARRIVAL_REASON_LABEL } from '../model/labels'
import type { SalesOrderDetail } from '../model/types'

type Step = {
  title: string
  /** 처리한 사람 (이름과 사번), 아직이면 비움 */
  who?: string
  /** 처리 시각이나 예정 안내 */
  when: string
  /** 한 줄 더 (거절, 취소 사유, 출고 일자와 송장번호, 도착 차이 사유) */
  detail?: string
  state: 'done' | 'todo' | 'stopped'
}

// 단계 점 색 (완료 파랑, 예정 회색 테두리, 거절이나 취소 빨강)
const DOT_CLASS: Record<Step['state'], string> = {
  done: 'bg-blue',
  todo: 'border-2 border-ctlLine bg-card',
  stopped: 'bg-red-fg',
}

const person = (name: string | null, id: string | null) =>
  id ? (name ? `${name} (${id})` : id) : undefined
const time = (value: string | null) => (value ? toDateTime(value) : '-')

/** 상세 응답으로 처리 단계 목록 만들기 (거절, 취소되면 그 단계가 마지막) */
function toSteps(order: SalesOrderDetail): Step[] {
  const requester = person(order.requestedByName, order.requestedBy)
  if (order.status === 'DRAFT') {
    return [
      {
        title: '작성 중 (임시저장)',
        who: requester,
        when: time(order.requestedAt),
        state: 'done',
      },
      { title: '요청 제출', when: '제출 전', state: 'todo' },
    ]
  }

  const steps: Step[] = [
    {
      title: '요청 제출',
      who: requester,
      when: time(order.requestedAt),
      state: 'done',
    },
  ]
  if (order.status === 'CANCELLED') {
    steps.push({
      title: order.cancelledBySide === 'HQ' ? '본사 취소' : '지점 취소',
      who: person(order.cancelledByName, order.cancelledBy),
      when: time(order.cancelledAt),
      detail: order.cancelReason ? `사유: ${order.cancelReason}` : undefined,
      state: 'stopped',
    })
    return steps
  }
  if (order.status === 'REJECTED') {
    steps.push({
      title: '본사 거절',
      who: person(order.rejectedByName, order.rejectedBy),
      when: time(order.rejectedAt),
      detail: order.rejectReason ? `사유: ${order.rejectReason}` : undefined,
      state: 'stopped',
    })
    return steps
  }

  steps.push(
    order.approvedAt
      ? {
          title: '본사 승인',
          who: person(order.approvedByName, order.approvedBy),
          when: time(order.approvedAt),
          state: 'done',
        }
      : {
          title: '본사 승인',
          when:
            order.status === 'APPROVING'
              ? '승인 처리 중 (재고 예약 확인 전)'
              : '검토 중',
          state: 'todo',
        },
  )
  steps.push(
    order.shippedAt
      ? {
          title: '출고',
          who: person(order.shippedByName, order.shippedBy),
          when: time(order.shippedAt),
          detail: [
            order.shippedDate && `출고 일자 ${order.shippedDate}`,
            order.trackingNumber && `송장 ${order.trackingNumber}`,
          ]
            .filter(Boolean)
            .join(', '),
          state: 'done',
        }
      : { title: '출고', when: '출고 전', state: 'todo' },
  )
  steps.push(
    order.receivedAt
      ? {
          title: '지점 도착 확인',
          who: person(order.receivedByName, order.receivedBy),
          when: time(order.receivedAt),
          detail: order.receiveDiscrepancyReason
            ? `차이 사유: ${ARRIVAL_REASON_LABEL[order.receiveDiscrepancyReason]}`
            : undefined,
          state: 'done',
        }
      : {
          title: '지점 도착 확인',
          when: order.requestedDeliveryDate
            ? `도착 희망일 ${order.requestedDeliveryDate}`
            : '도착 전',
          state: 'todo',
        },
  )
  return steps
}

/**
 * 발주 요청 처리 이력: 제출, 승인 (또는 거절, 취소), 출고, 도착을 세로 줄로
 * - 별도 이력 API가 없어서 상세의 처리 시각과 사람으로 만듦
 */
export function SalesOrderHistory({ order }: { order: SalesOrderDetail }) {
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
                  : step.state === 'stopped'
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
                {step.detail}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
