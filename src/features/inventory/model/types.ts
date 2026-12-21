/** HQ: 본사 창고, BRANCH: 지점 창고 (지점마다 창고 1개) */
export type WarehouseType = 'HQ' | 'BRANCH'

/** 창고(erp-inventory WarehouseResponse) */
export type Warehouse = {
  id: number
  /** 예) WH-HQ-001, WH-BR-001 (지점 창고 코드 = 지점 코드) */
  code: string
  name: string
  type: WarehouseType
  address: string
  /** 지점 창고에 부품을 보내는 본사 창고 코드, 본사 창고는 null */
  supplyWarehouseCode: string | null
  /** false면 비활성 */
  active: boolean
}

/** 창고 등록 요청 (POST /api/inventory/warehouses, 새 창고는 활성으로 시작) */
export type CreateWarehouseInput = Omit<Warehouse, 'id' | 'active'> // 서버에서 정하는 값 제외

/**
 * 창고 수정 요청 (PATCH /api/inventory/warehouses/{id}, 보낸 항목 바뀜)
 * - 코드 유형 변경 불가
 * - active: false는 비활성화, true는 다시 활성화
 */
export type UpdateWarehouseInput = Partial<
  Pick<Warehouse, 'name' | 'address' | 'active'>
> & {
  supplyWarehouseCode?: string
}

/**
 * 재고 상태 (서버가 현재고와 안전재고로 계산)
 * - GONE 없음 (현재고 0), WARN 부족 (안전재고 미만), OK 정상, OVER 과잉 (안전재고 3배 초과)
 * - 안전재고 0은 미설정이라 정상으로 봄 (현재고 0이면 없음)
 */
export type StockStatus = 'GONE' | 'WARN' | 'OK' | 'OVER'

/** 재고 목록 정렬 기준 (서버 StockSort, 같은 값이면 부품 코드, 창고 코드 순) */
export type StockSort =
  | 'ITEM_NAME'
  | 'SKU'
  | 'WAREHOUSE'
  | 'CURRENT_STOCK'
  | 'SAFETY_STOCK'
  | 'SAFETY_RATIO'
  | 'STATUS'
  | 'LAST_ADJUSTED_AT'

/** 재고 한 행 = 창고 x 부품 (erp-inventory StockResponse) */
export type Stock = {
  id: number
  sku: string
  /** 부품명, 부품 마스터에 없는 SKU면 null */
  itemName: string | null
  warehouseCode: string
  warehouseName: string
  currentStock: number
  reservedStock: number
  /** 가용 재고 = 현재고 - 예약 재고 */
  availableStock: number
  /** 0이면 미설정 (화면은 -) */
  safetyStock: number
  location: string | null
  status: StockStatus
  /** 최근 조정 일시 (초기 재고 등록 제외), 없으면 null */
  lastAdjustedAt: string | null
}

/** 재고 목록 한 쪽 (page는 0부터) */
export type StockPage = {
  content: Stock[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** 재고 목록 조회 조건 (GET /api/inventory/stocks, 지점 사용자는 자기 창고만) */
export type StockListParams = {
  /** 부품명 또는 부품 코드 일부 (최대 50자) */
  keyword?: string
  /** 창고 코드 여러 개 쉼표로, 없으면 전체 */
  warehouseCodes?: string
  status?: StockStatus
  /** 생략하면 부품명 */
  sort?: StockSort
  /** 생략하면 ASC */
  direction?: 'ASC' | 'DESC'
  /** 0부터 */
  page: number
  size: number
}

/** 재고 KPI (GET /api/inventory/stocks/summary, 본사는 전사, 지점은 자기 창고) */
export type StockSummary = {
  /** 활성 부품 수 (여러 창고에 있어도 1) */
  totalSkuCount: number
  /** 부족(WARN) 재고 행 수 */
  lowStockCount: number
  /** 없음 (GONE) 재고 행 수 */
  outOfStockCount: number
  /** 오늘 포함 최근 7일 조정 건수 (초기 재고 등록 제외) */
  recentAdjustmentCount: number
}

/**
 * 대시보드 재고 KPI (GET /api/inventory/dashboard/kpi, 본사 전용, 전사)
 * - 재고 조회 KPI와 달리 부족, 무재고는 품번(SKU) 수 (여러 창고에서 부족해도 1)
 */
export type DashboardStockKpi = {
  /** 활성 부품 수, 부품 서비스 장애면 null (이 카드만 -) */
  totalSkuCount: number | null
  /** 안전재고 미만 (WARN) 품번 수 */
  lowStockCount: number
  /** 현재고 0 (GONE) 품번 수 */
  outOfStockCount: number
  /** 오늘 포함 최근 7일 조정 건수 (초기 재고 등록 제외) */
  recentAdjustmentCount: number
}

/** 재고 이동 구분: 입고, 출고, 조정, 창고 간 이동 */
export type MovementType = 'INBOUND' | 'OUTBOUND' | 'ADJUST' | 'TRANSFER'

/** 부품 상세의 창고 한 곳 재고 */
export type WarehouseStock = {
  warehouseCode: string
  warehouseName: string
  currentStock: number
  reservedStock: number
  availableStock: number
  /** 0이면 미설정 (화면은 -) */
  safetyStock: number
  status: StockStatus
}

/** 부품 상세의 최근 이동 한 건 */
export type RecentMovement = {
  createdAt: string
  warehouseCode: string
  movementType: MovementType
  /** 늘면 +, 줄면 - */
  quantityChange: number
  /** 처리 번호 (구매주문 번호 등) */
  referenceNo: string | null
  /** 처리한 직원 사번, 시스템 처리는 SYSTEM */
  performedBy: string
  /** 처리한 직원 이름 (처리 시점 이름, 시스템 처리는 "시스템", 예전 기록은 null) */
  performedByName: string | null
}

/** 부품 상세 (GET /api/inventory/items/stocks?sku=, 조회 범위 안 창고만) */
export type ItemStock = {
  sku: string
  /** 부품 마스터에 없는 SKU면 null */
  itemName: string | null
  category: string | null
  /** false면 비활성 부품 (부품 마스터에 없어도 false) */
  active: boolean
  totalCurrentStock: number
  totalAvailableStock: number
  /** 창고 코드 순 */
  warehouses: WarehouseStock[]
  /** 최근 5건, 최신순 */
  recentMovements: RecentMovement[]
}

/** 재고 조정 유형: 증가(더할 수량), 감소(뺄 수량), 실사 보정(실제로 센 최종 수량) */
export type AdjustmentType = 'INCREASE' | 'DECREASE' | 'STOCKTAKE'

/** 재고 조정 사유: 입고 누락, 파손, 실사 보정, 반품, 기타 (기타는 메모 필수) */
export type AdjustmentReason =
  'MISSING_INBOUND' | 'DAMAGED' | 'STOCKTAKE' | 'RETURN' | 'OTHER'

/** 재고 조정 요청 (POST /api/inventory/adjustments, ADMIN, HQ_MANAGER) */
export type AdjustmentInput = {
  /** 요청 키: 저장을 처음 누를 때 만들고 재시도에도 같은 값 (같은 키는 한 번만 반영) */
  idempotencyKey: string
  warehouseCode: string
  sku: string
  type: AdjustmentType
  /** 증가, 감소는 1 이상 (바꿀 양), 실사 보정은 0 이상 (최종 수량), 최대 1,000,000 */
  quantity: number
  /** 화면에 보인 현재 재고 (없던 조합이면 0), 서버 값과 다르면 409 */
  expectedCurrentStock: number
  reason: AdjustmentReason
  /** 500자 이내, 사유가 기타면 필수 */
  memo?: string
}

/** 재고 조정 결과 (조정 전후 재고와 남긴 이력) */
export type AdjustmentResult = {
  /** 조정 번호 (예: ADJ-20261215-3F9A1C2B), 재고 이력의 처리 번호 */
  adjustmentNo: string
  warehouseCode: string
  sku: string
  type: AdjustmentType
  reason: AdjustmentReason
  memo: string | null
  previousStock: number
  /** 실제 변화량 (+, -) */
  quantityChange: number
  currentStock: number
  reservedStock: number
  availableStock: number
  status: StockStatus
  performedBy: string
  createdAt: string
}

/** 재고 이력 정렬 기준 (서버 MovementSort, 같은 값이면 최신순) */
export type MovementSort =
  | 'CREATED_AT'
  | 'SKU'
  | 'WAREHOUSE'
  | 'MOVEMENT_TYPE'
  | 'QUANTITY'
  | 'PERFORMED_BY'

/** 재고 이력 한 건 (erp-inventory MovementResponse) */
export type Movement = {
  id: number
  sku: string
  /** 부품 마스터에 없는 SKU면 null (비활성 부품도 이름이 옴) */
  itemName: string | null
  warehouseCode: string
  /** 비활성 창고도 이름이 옴 (이력은 과거 사실) */
  warehouseName: string
  movementType: MovementType
  /** 늘면 +, 줄면 - */
  quantityChange: number
  /** 처리 번호 (구매주문 번호, 판매주문 번호, 조정 번호, INITIAL-STOCK 등) */
  referenceNo: string | null
  /** 처리한 직원 사번, 초기 재고는 SYSTEM */
  performedBy: string
  /** 처리한 직원 이름 (처리 시점 이름, 초기 재고는 "시스템", 예전 기록은 null) */
  performedByName: string | null
  /** 조정 사유 (재고 조정만) */
  reason: AdjustmentReason | null
  /** 조정 메모 (재고 조정만, 없을 수 있음) */
  memo: string | null
  /** 한국 시간 (예: 2026-12-14T15:44:11.893+09:00) */
  createdAt: string
}

/** 재고 이력 한 쪽 (page는 0부터) */
export type MovementPage = {
  content: Movement[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** 재고 이력 조회 조건 (GET /api/inventory/movements, 지점 사용자는 자기 창고만) */
export type MovementListParams = {
  /** 부품명 또는 부품 코드 일부 (최대 100자) */
  keyword?: string
  /** 창고 코드 여러 개를 쉼표로, 없으면 전체 */
  warehouseCodes?: string
  /** 부품 코드 정확히 일치 (재고 조회의 "전체 이력 보기") */
  sku?: string
  /** 이동 유형 여러 개를 쉼표로, 없으면 전체 */
  movementTypes?: string
  /** 시작일 yyyy-MM-dd (포함), 시작일부터 종료일까지 최대 365일 */
  from: string
  /** 종료일 yyyy-MM-dd (포함) */
  to: string
  /** 생략하면 일시 */
  sort?: MovementSort
  /** 생략하면 DESC */
  direction?: 'ASC' | 'DESC'
  /** 0부터 */
  page: number
  /** 1~100 */
  size: number
}
