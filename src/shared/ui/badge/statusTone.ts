import type { BadgeTone } from './Badge'

/**
 * 상태 뜻별 배지 색 (모든 도메인이 같은 기준으로 고름, UI 리뷰 공통 규칙)
 * - 빨강은 거절, 정지 같은 부정적 결과에만 (취소는 중립 종료라 회색)
 * - 도메인 상태 표 (PO_STATUS, SO_STATUS 등)는 색을 직접 쓰지 않고 여기서 고름
 */
export const STATUS_TONE = {
  /** 임시 (작성 중) */
  draft: 'gray',
  /** 내가 처리해야 함 (승인 대기, 계정 대기) */
  action: 'amber',
  /** 진행 중 (확정, 입고 처리 중, 출고 대기, 배송 중) */
  progress: 'blue',
  /** 완료, 정상 (입고 완료, 도착, 활성) */
  done: 'green',
  /** 부정적 결과 (거절, 정지) */
  negative: 'red',
  /** 중립 종료 (취소, 비활성) */
  closed: 'gray',
} as const satisfies Record<string, BadgeTone>
