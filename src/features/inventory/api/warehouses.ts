import { useQuery } from '@tanstack/react-query'
import { MOCK_WAREHOUSES } from './mockWarehouses'
import type { Warehouse } from '../model/types'

/** 창고 쿼리 키 - 등록, 수정 뒤 목록을 다시 불러올 때 이 키로 찾음 */
export const warehouseKeys = {
  all: ['warehouses'] as const,
  list: () => ['warehouses', 'list'] as const,
}

/**
 * 창고 목록 조회 (GET /api/inventory/warehouses)
 * 백엔드는 페이지 없이 전체 목록 줌 -> 검색, 필터, 패이지 나누기 (화면 처리)
 * 연동 이슈 발급되면 api.get<Warehouse[]>('/inventory/warehouses') 한 줄로 변경 예정
 */
export async function getWarehouses(): Promise<Warehouse[]> {
  // 실제 요청처럼 잠시 기다림 (로딩 표시 확인용)
  await new Promise((resolve) => setTimeout(resolve, 300))
  return [...MOCK_WAREHOUSES]
}

/** 창고 목록 쿼리 - 재고 화면의 창고 필터, 상단 바의 지점 이름에서도 같이 씀 */
export function useWarehouses() {
  return useQuery({
    queryKey: warehouseKeys.list(),
    queryFn: getWarehouses,
  })
}
