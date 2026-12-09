import { api } from '@/shared/api/client'
import type { VendorListParams, VendorPage } from '../model/types'
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'

/** 공급사 쿼리 키 - 등록, 수정 뒤 목록을 다시 불러올 때 이 키로 찾음 */
export const vendorKeys = {
  all: ['vendors'] as const,
  list: (params: VendorListParams) => ['vendors', 'list', params] as const,
}

/**
 * 공급사 목록 조회 (GET /api/v1/vendors)
 * - 검색, 상태, 쪽 나누기는 서버가 처리, 기본 정렬은 코드 오름차순
 */
export function getVendors(params: VendorListParams) {
  return api.get<VendorPage>('/v1/vendors', params)
}

/** 공급사 목록 쿼리 - 조건 변경되어도 새 결과 나올 때까지 이전 목록 보여줌 */
export function useVendors(params: VendorListParams) {
  return useQuery({
    queryKey: vendorKeys.list(params),
    queryFn: () => getVendors(params),
    placeholderData: keepPreviousData,
  })
}

/** 상태 탭에서 보여줄 건수 (전체, 활성, 비활성)
 * - 목록 API가 건수를 따로 주지 않아서, 탭마다 1건만 요청하고 totalElements 사용
 */
export function useVendorCounts(keyword?: string) {
  const results = useQueries({
    queries: [undefined, true, false].map((active) => {
      const params = { keyword, active, page: 0, size: 1 }
      return {
        queryKey: vendorKeys.list(params),
        queryFn: () => getVendors(params),
      }
    }),
  })
  const [all, active, inactive] = results.map(
    (result) => result.data?.totalElements,
  )
  return { all, active, inactive }
}
