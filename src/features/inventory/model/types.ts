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
  /** 처리한 직원 사번, 시스템 ㅓㅊ리는 SYSTEM */
  performedBy: string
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
