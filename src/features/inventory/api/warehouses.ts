import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
  Warehouse,
} from '../model/types'

/** 창고 쿼리 키 - 등록, 수정 뒤 목록을 다시 불러올 때 이 키로 찾음 */
export const warehouseKeys = {
  all: ['warehouses'] as const,
  list: () => ['warehouses', 'list'] as const,
}

/**
 * 창고 목록 조회 (GET /api/inventory/warehouses)
 * 백엔드는 페이지 없이 전체 목록 줌 -> 검색, 필터, 패이지 나누기 (화면 처리)
 */
export function getWarehouses() {
  return api.get<Warehouse[]>('/inventory/warehouse')
}

/** 창고 목록 쿼리 - 재고 화면의 창고 필터, 상단 바의 지점 이름에서도 같이 씀 */
export function useWarehouses() {
  return useQuery({
    queryKey: warehouseKeys.list(),
    queryFn: getWarehouses,
  })
}

/** 창고 등록 (POST /api/inventory/warehouses)
 * 지금은 임시 데이터에 추가, 백엔드와 동일 규칙으로 오류 던지기
 * 연동 이슈 발급 이후 api.post<Warehouse>('/inventory/warehouses', input) 한 줄로 변경 예정임
 */
export function createWarehouse(input: CreateWarehouseInput) {
  return api.post<Warehouse>('/inventory/warehouses', input)
}

/** 창고 등록 - 성공하면 창고 목록 다시 불러옴 */
export function useCreateWarehouse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createWarehouse,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: warehouseKeys.all }),
  })
}

/**
 * 창고 수정 (PATCH /api/inventory/warehouses/{id} - 비활성화는 active: false)
 * 지금은 임시 데이터 변경, 백엔드와 동일 규칙으로 오류 던짐
 * 연동 이슈 발급 시 api.patch<Warehouse>(`/inventory/warehouses/${id}`, input) 한 줄로 변경 예정
 */
export function updateWarehouse(id: number, input: UpdateWarehouseInput) {
  return api.patch<Warehouse>(`/inventory/warehouses/${id}`, input)
}

/** 창고 수정 - 성공하면 창고 목록을 다시 불러옴 */
export function useUpdateWarehouse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateWarehouseInput }) =>
      updateWarehouse(id, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: warehouseKeys.all }),
  })
}
