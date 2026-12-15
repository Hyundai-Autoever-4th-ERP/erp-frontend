/** 부품 (erp-item Item) */
export type Item = {
  id: number
  sku: string
  name: string
  category: string
  /** EA, SET, L */
  unit: string
  /** 안전재고 (기본): 창고별 값이 없을 때 쓰는 기준 수량 */
  safetyStock: number
  /** 현재 단가 (원) */
  unitPrice: number
  /** false면 비활성 (삭제 대신 비활성화) */
  active: boolean
}

/** 부품 목록 한 쪽 (erp-item ItemPage, page는 0부터) */
export type ItemPage = {
  content: Item[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** 부품 목록 조회 조건 (GET /api/v1/items) */
export type ItemListParams = {
  /** SKU 또는 부품명 일부 */
  q?: string
  /** 분류명 정확히 일치 */
  category?: string
  /** 생략하면 전체 */
  active?: boolean
  /** 쉼표로 구분한 SKU (최대 100개), 이 부품들만 조회 */
  skus?: string
  /** 0부터 */
  page: number
  size: number
}

/** 부품 등록 요청 (POST /api/v1/items, 새 부품은 기본 '활성'으로 등록됨) */
export type CreateItemInput = {
  sku: string
  name: string
  category: string
  unit: string
  safetyStock: number
  unitPrice: number
}

/** 부품 수정 요청 (PATCH /api/v1/items/{sku}, 바꿀 항목만 보냄, SKU와 단위는 못 바꿈) */
export type UpdateItemInput = Partial<
  Pick<Item, 'name' | 'category' | 'safetyStock' | 'unitPrice' | 'active'>
>
