import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { MovementListParams, MovementPage } from '../model/types'

/** 재고 이력 쿼리 키 (재고 키 아래에 둬서 재고 조정 뒤 함께 다시 불러옴) */
export const movementKeys = {
  list: (params: MovementListParams) =>
    ['stocks', 'movements', params] as const,
}

/**
 * 재고 이력 (GET /api/inventory/movements)
 * - 검색, 필터, 정렬, 쪽 나누기는 서버가 처리, 기본 최근 30일 일시 내림차순
 * - 지점 사용자는 자기 창고만 받음 (다른 창고를 보내면 403)
 * - 범위를 넘는 쪽은 빈 목록 (totalPages로 마지막 쪽을 알 수 있음)
 */
export function getMovements(params: MovementListParams) {
  return api.get<MovementPage>('/inventory/movements', params)
}

/** 재고 이력 쿼리 - enabled: false면 조회하지 않음 (기간이 잘못됐을 때) */
export function useMovements(
  params: MovementListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: movementKeys.list(params),
    queryFn: () => getMovements(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}
