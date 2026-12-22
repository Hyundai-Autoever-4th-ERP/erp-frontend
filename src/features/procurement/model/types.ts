/** 공급사 목록 한 줄 (erp-procurement VendorSummaryResponse) */
export type VendorSummary = {
  /** VD- + 숫자 3자리 (예: VD-001), 등록 후 변경 불가 */
  code: string
  name: string
  /** 담당자, 연락처, 주소는 비어 있을 수 있음 (null) */
  contactPerson: string | null
  phone: string | null
  address: string | null
  /** false면 거래 중단 (비활성) */
  active: boolean
}

/** 공급사 목록 한 쪽 */
export type VendorPage = {
  content: VendorSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** 공급사 목록 조회 조건 (GET /api/v1/vendors) */
export type VendorListParams = {
  /** 공급사 코드나 이름 일부 */
  keyword?: string
  /** 생략하면 전체 */
  active?: boolean
  /** 0부터 */
  page: number
  size: number
}

/** 공급사 상세 (erp-procurement VendorDetailResponse, 지금은 목록 한 줄과 항목이 같음) */
export type Vendor = VendorSummary

/** 공급사 등록 요청 (POST /api/v1/vendors, 새 공급사는 항상 활성) */
export type CreateVendorInput = {
  code: string
  name: string
  contactPerson?: string
  phone?: string
  address?: string
}

/** 공급사 수정 요청 (PATCH /api/v1/vendors/{code}, 보낸 항목만 바뀜)
 * - 코드는 바꿀 수 없음, 공급사명 비울 수 없음
 * - 담당자, 연락처, 주소는 ''을 보내면 비울 수 있음
 * - active: false는 거래 중단, true는 거래 재개
 */
export type UpdateVendorInput = {
  name?: string
  contactPerson?: string
  phone?: string
  address?: string
  active?: boolean
}

/**
 * 구매주문 상태 (erp-procurement PurchaseOrderStatus)
 * - DRAFT 작성 중, CONFIRMED 확정 (입고 대기), RECEIVED 입고 완료, CANCELLED 취소
 * - RECEIVING 입고 처리 중: 재고 반영 결과를 확인하지 못한 상태, 다시 입고하면 이어서 처리 (취소 불가)
 */
export type PurchaseOrderStatus =
  'DRAFT' | 'CONFIRMED' | 'RECEIVING' | 'RECEIVED' | 'CANCELLED'

/** 구매주문 목록 한 줄 (erp-procurement PurchaseOrderSummaryResponse) */
export type PurchaseOrderSummary = {
  poNumber: string
  vendorCode: string
  vendorName: string
  /** 품목 수 */
  lineCount: number
  /** 총액 (원, 부가세 별도) */
  totalAmount: number
  status: PurchaseOrderStatus
  /** 도착 예정일 (yyyy-MM-dd), 정하지 않은 작성 중 발주는 null */
  expectedArrival: string | null
  receivedAt: string | null
  cancelledAt: string | null
  /** 작성자 사번 */
  createdBy: string
  createdByName: string
  createdAt: string
}

/** 상태 탭 건수 - 상태 조건만 빼고 나머지 검색 조건 적용한 건수 */
export type PurchaseOrderStatusCounts = {
  all: number
  draft: number
  confirmed: number
  receiving: number
  received: number
  cancelled: number
}

/** 구매주문 목록 응답 (페이지 + 상태 탭 건수) */
export type PurchaseOrderPage = {
  content: PurchaseOrderSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  statusCounts: PurchaseOrderStatusCounts
}

/**
 * 구매주문 목록 조회 조건 (GET /api/v1/purchase-orders)
 * - from, to는 작성일 기준 (yyyy-MM-dd), 둘 다 보내거나 둘 다 생략, 최대 365일
 * - keyword는 발주번호나 공급사명의 일부
 */
export type PurchaseOrderListParams = {
  status?: PurchaseOrderStatus
  vendorCode?: string
  from?: string
  to?: string
  keyword?: string
  /** true면 확정이면서 도착 예정일이 지난 발주만 */
  delayed?: boolean
  page: number
  size: number
}

/** 구매주문 현황 숫자 (GET /api/v1/purchase-orders/summary, 검색 조건과 관계없는 전체 현황) */
export type PurchaseOrderKpi = {
  /** 취소를 뺀 전체 */
  activeTotal: number
  /** 작성 중 */
  draft: number
  /** 확정 (입고 대기) */
  confirmed: number
  /** 확정이면서 도착 예정일이 지난 발주 (confirmed에 포함) */
  delayed: number
}

/** 구매주문 품목 한 줄 (erp-procurement PurchaseOrderLineResponse) */
export type PurchaseOrderLine = {
  lineNo: number
  sku: string
  /** 작성 시점 부품명 */
  name: string
  /** 작성 시점 단가 (원) */
  unitPrice: number
  quantity: number
  /** 지금까지 입고된 수량 */
  receivedQuantity: number
  /** 단가 x 수량 */
  lineAmount: number
}

/** 구매주문 상세 (erp-procurement PurchaseOrderDetailResponse) */
export type PurchaseOrderDetail = Omit<
  PurchaseOrderSummary,
  'lineCount' | 'expectedArrival'
> & {
  targetWarehouseCode: string
  expectedArrival: string
  note: string | null
  confirmedBy: string | null
  /** 확정한 사람 이름 (확정 시점 이름, 확정 전에는 null) */
  confirmedByName: string | null
  confirmedAt: string | null
  receivedBy: string | null
  /** 입고한 사람 이름 (입고 전에는 null) */
  receivedByName: string | null
  cancelledBy: string | null
  /** 취소한 사람 이름 (취소 전에는 null) */
  cancelledByName: string | null
  cancelReason: string | null
  lines: PurchaseOrderLine[]
  /** 저장할 때마다 1씩 늘어남, 수정, 확정, 취소 요청에 같이 보내서 그 사이 다른 사람이 바꿨는지 서버가 확인 */
  version: number
}

/**
 * 구매주문 작성 요청 (POST /api/v1/purchase-orders, 작성 중 상태로 만들어짐)
 * - 품목은 SKU와 수량만 보냄, 부품명과 단가는 서버가 작성 시점 값으로 채움
 * - 품목 1~100개, 같은 SKU는 한 줄, 도착 예정일은 오늘(한국 시간) 이후
 */
export type CreatePurchaseOrderInput = {
  vendorCode: string
  targetWarehouseCode: string
  expectedArrival: string
  note?: string
  lines: { sku: string; quantity: number }[]
}

/**
 * 작성 중 구매주문 수정 요청 (PATCH /api/v1/purchase-orders/{poNumber}, 보낸 항목만 바뀜)
 * - 공급사는 바꿀 수 없음 (바꾸려면 취소 후 다시 작성)
 * - note에 ''을 보내면 메모를 지움
 * - lines를 보내면 품목 전체 교체, 원래 있던 SKU는 작성 시점 이름과 단가 유지
 */
export type UpdatePurchaseOrderInput = {
  targetWarehouseCode?: string
  expectedArrival?: string
  note?: string
  lines?: { sku: string; quantity: number }[]
}
