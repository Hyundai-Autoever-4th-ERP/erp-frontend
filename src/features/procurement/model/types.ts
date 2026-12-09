/** 공급사 목록 한 줄 (erp-procurement VendorSummaryResponse) */
export type VendorSummary = {
  /** VD- + 숫자 3자리 (예: VD-001), 등록 후 변경 불가 */
  code: string
  name: string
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
