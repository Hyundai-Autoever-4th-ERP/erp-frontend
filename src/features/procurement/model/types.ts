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

/** 공급사 상세 (erp-procurement VendorDetailResponse) */
export type Vendor = VendorSummary & {
  contactPerson: string | null
  phone: string | null
  address: string | null
}

/** 공급사 등록 요청 (POST /api/v1/vendors, 새 공급사는 항상 활성) */
export type CreateVendorInput = {
  code: string
  name: string
  contactPerson?: string
  phone?: string
  address?: string
}
