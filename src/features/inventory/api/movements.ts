import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  MovementListParams,
  MovementPage,
  MovementType,
} from '../model/types'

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

/**
 * 날짜별, 유형별 이력 건수 (대시보드 차트)
 * - 집계 API가 없어서 날짜 하루, 유형 하나씩 목록을 1건만 불러 전체 건수 (totalElement)를 씀
 * - counts[날짜][유형] = 건수 (불러오는 중이면 undefined)
 */
export function useMovementCounts(dates: string[], types: MovementType[]) {
  const pairs = dates.flatMap((date) => types.map((type) => ({ date, type })))
  return useQueries({
    queries: pairs.map(({ date, type }) => {
      const params: MovementListParams = {
        movementTypes: type,
        from: date,
        to: date,
        page: 0,
        size: 1,
      }
      return {
        queryKey: movementKeys.list(params),
        queryFn: () => getMovements(params),
      }
    }),
    combine: (results) => {
      const counts: Record<string, Partial<Record<MovementType, number>>> = {}
      results.forEach((result, index) => {
        const { date, type } = pairs[index]
        counts[date] = { ...counts[date], [type]: result.data?.totalElements }
      })
      return {
        counts,
        isPending: results.some((result) => result.isPending),
        isError: results.some((result) => result.isError),
        refetch: () =>
          Promise.all(
            results
              .filter((result) => result.isError)
              .map((result) => result.refetch()),
          ),
      }
    },
  })
}
