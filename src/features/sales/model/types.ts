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
  /** 상태 여러 개를 쉼표로, 없으면 작성 중, 거절, 취소를 뺀 진행 상태 (목록 화면은 고르지 않으면 모든 상태를 보냄) */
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

/** 품목 우선순위 (긴급, 일반), 긴급이 하나라도 있으면 요청서가 긴급 */
export type SalesOrderPriority = 'URGENT' | 'NORMAL'

/** 발주 요청 작성의 품목 한 줄 (부품명, 단위, 단가는 서버가 부품 정보에서 채움) */
export type SalesOrderLineInput = {
  sku: string
  /** 1 이상 정수 */
  quantity: number
  /** 생략하면 일반 */
  priority?: SalesOrderPriority
}

/**
 * 발주 요청 작성, 임시저장 (POST /api/v1/sales-orders, POST /api/v1/sales-orders/drafts)
 * - 요청 지점과 요청자는 로그인 정보로 정해짐
 */
export type CreateSalesOrderInput = {
  /** 도착 희망일 yyyy-MM-dd (오늘부터 60일 이후까지) */
  requestedDeliveryDate: string
  /** 500자 이내 */
  note?: string
  /** 1~100개, 같은 SKU는 한 줄 */
  lines: SalesOrderLineInput[]
}

/** 임시저장한 요청서 수정 (PATCH, 보낸 항목만 바뀜, note는 ''이면 지움, lines는 보내면 전체 교체) */
export type UpdateSalesOrderInput = Partial<CreateSalesOrderInput>

/** 발주 요청서 품목 한 줄 (erp-sales SalesOrderLineResponse) */
export type SalesOrderLine = {
  lineNo: number
  sku: string
  /** 작성 시점 부품명 */
  name: string
  /** 작성 시점 단위 */
  unit: string | null
  /** 작성 시점 단가 (원) */
  unitPrice: number
  quantity: number
  priority: SalesOrderPriority
  /** 도착 확인한 수량, 도착 전이면 null */
  receivedQuantity: number | null
}

/** 도착 차이 사유 (출고 수량과 다르게 도착한 품목이 있을 때) */
export type ArrivalDiscrepancyReason = 'MISSING' | 'DAMAGED' | 'OTHER'

/** 취소한 쪽 (지점이 승인 전에 취소, 본사가 출고 전에 취소) */
export type SalesOrderCancelSide = 'BRANCH' | 'HQ'

/** 발주 요청서 상세 (erp-sales SalesOrderDetailResponse, 화면에서 쓰는 항목) */
export type SalesOrderDetail = Omit<
  SalesOrderSummary,
  'delayed' | 'lineCount'
> & {
  note: string | null
  /** 승인 (승인 전에는 셋 다 null) */
  approvedBy: string | null
  approvedByName: string | null
  approvedAt: string | null
  /** 거절 (거절 전에는 넷 다 null) */
  rejectedBy: string | null
  rejectedByName: string | null
  rejectedAt: string | null
  rejectReason: string | null
  /** 취소 (지점 취소 또는 본사 취소, 취소 전에는 넷 다 null) */
  cancelledBy: string | null
  cancelledByName: string | null
  cancelledAt: string | null
  cancelReason: string | null
  /** 재고를 잡은 본사 창고 코드 (승인 처리 전에는 null) */
  fromWarehouseCode: string | null
  /** 출고 (출고 전에는 null) */
  shippedBy: string | null
  shippedByName: string | null
  /** 출고를 누른 시각 (서버 기록) */
  shippedAt: string | null
  /** 실제 출고한 날 yyyy-MM-dd (사람이 입력, 출고 시각과 다를 수 있음) */
  shippedDate: string | null
  /** 송장번호 (없으면 null) */
  trackingNumber: string | null
  /** 출고 메모 (없으면 null) */
  shipMemo: string | null
  /** 본사 취소를 시작해 재고 해제 결과를 기다리는 중 (이때는 출고가 막힘) */
  hqCancelStarted: boolean
  /** 취소한 쪽 (지점 BRANCH, 본사 HQ, 취소 전이면 null) */
  cancelledBySide: SalesOrderCancelSide | null
  /** 지점 도착 확인 (도착 전에는 null) */
  receivedBy: string | null
  receivedByName: string | null
  receivedAt: string | null
  /** 도착 확인을 시작했는지 (배송 중인데 true면 지점 재고 반영 결과를 받지 못한 것, 같은 내용으로 다시 확인) */
  receivingStarted: boolean
  /** 도착 차이 사유 (차이가 없거나 도착 확인 전이면 null) */
  receiveDiscrepancyReason: ArrivalDiscrepancyReason | null
  /** 도착 메모 (없거나 도착 확인 전이면 null) */
  receiveMemo: string | null
  /** 수정, 제출, 취소할 때 그대로 보내는 버전 */
  version: number
  lines: SalesOrderLine[]
}
