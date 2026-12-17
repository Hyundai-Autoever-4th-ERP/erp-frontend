/**
 * 발주 요청서 상태 (erp-sales SalesOrderStatus)
 * - DRAFT 작성 중 (지점에만 보임) -> REQUESTED 승인 대기 -> APPROVING 승인 처리 중 (재고 예약 중)
 *   -> APPROVED 출고 대기 -> SHIPPED 배송 중 -> RECEIVED 도착
 * - REQUESTED -> REJECTED 거절, DRAFT 또는 REQUESTED -> CANCELLED 지점 취소
 */
export type SalesOrderStatus =
  | 'DRAFT'
  | 'REQUESTED'
  | 'APPROVING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SHIPPED'
  | 'RECEIVED'
  | 'CANCELLED'

/** 발주 요청서 목록 한 줄 (erp-sales SalesOrderSummaryResponse) */
export type SalesOrderSummary = {
  /** 예) SO-2026-0001 */
  soNumber: string
  /** 요청 지점 코드 (= 지점 창고 코드, 예: WH-BR-001) */
  branchCode: string
  status: SalesOrderStatus
  /** 긴급 요청서 */
  urgent: boolean
  /** 도착 희망일이 오늘 이전인데 아직 도착하지 않음 */
  delayed: boolean
  lineCount: number
  /** 품목 단위가 모두 같을 때만 합계, 섞이면 null (화면은 -) */
  totalQuantity: number | null
  /** 총 금액 (원) */
  totalAmount: number
  /** 요청자 사번 */
  requestedBy: string
  /** 요청 시점의 요청자 이름 */
  requestedByName: string
  /** 요청 시각 (한국 시간, 제출 전이면 null일 수 있음) */
  requestedAt: string | null
  /** 도착 희망일 yyyy-MM-dd */
  requestedDeliveryDate: string | null
}

/** 상태별 건수 (상태 조건만 뺀 나머지 검색 조건 적용, all은 진행 상태 합계) */
export type SalesOrderStatusCounts = {
  all: number
  draft: number
  requested: number
  approving: number
  approved: number
  rejected: number
  shipped: number
  received: number
  cancelled: number
}

/** 발주 요청서 목록 한 쪽 (page는 0부터) */
export type SalesOrderPage = {
  content: SalesOrderSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  statusCounts: SalesOrderStatusCounts
}

/** 발주 요청서 정렬 기준 (서버가 허용하는 필드만) */
export type SalesOrderSort =
  'requestedAt' | 'requestedDeliveryDate' | 'totalQuantity' | 'totalAmount'

/** 발주 요청서 목록 조회 조건 (GET /api/v1/sales-orders, 지점 사용자는 자기 지점만) */
export type SalesOrderListParams = {
  /** 상태 여러 개를 쉼표로, 없으면 작성 중, 거절, 취소를 뺀 진행 상태 */
  status?: string
  /** 지점 코드 (본사만, 지점 사용자가 보내면 무시) */
  branchCode?: string
  /** 요청일 시작 yyyy-MM-dd (to와 함께, 최대 365일) */
  from: string
  to: string
  /** true면 지연 요청서만 */
  delayed?: boolean
  /** 요청번호, 지점 코드, 부품 코드나 이름 일부 */
  keyword?: string
  /** 0부터 */
  page: number
  /** 10, 20, 50 */
  size: number
  /** 예) requestedAt,desc (생략하면 요청일 최신순) */
  sort?: string
}

/** 발주 요청 KPI (GET /api/v1/sales-orders/summary, 요청일 기간만 적용) */
export type SalesOrderKpi = {
  /** 작성 중, 거절, 취소를 뺀 전체 (승인 처리 중 포함) */
  activeTotal: number
  /** 승인 대기 */
  requested: number
  /** 출고 대기 */
  approved: number
  /** 배송 중 (지점 화면의 도착 대기) */
  shipped: number
  /** 지연 (승인 처리 중 포함) */
  delayed: number
}
