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
 * 백엔드는 페이지 없이 전체 목록 줌 -> 검색, 필터, 페이지 나누기 (화면 처리)
 */
export function getWarehouses() {
  return api.get<Warehouse[]>('/inventory/warehouses')
}

// 본사 창고 먼저, 같은 유형끼리는 코드 순 (서버 순서와 관계없이 모든 화면이 같은 순서)
function hqFirst(warehouses: Warehouse[]) {
  return [...warehouses].sort(
    (a, b) =>
      Number(a.type !== 'HQ') - Number(b.type !== 'HQ') ||
      a.code.localeCompare(b.code),
  )
}

/** 창고 목록 쿼리 - 재고 화면의 창고 필터, 상단 바의 지점 이름에서도 같이 씀 (본사 창고 먼저) */
export function useWarehouses() {
  return useQuery({
    queryKey: warehouseKeys.list(),
    queryFn: getWarehouses,
    select: hqFirst,
  })
}

/** 창고 등록 (POST /api/inventory/warehouses)
 * - 같은 코드가 있으면 409 DUPLICATE_WAREHOUSE_CODE
 * - 공급 창고가 활성 본사 창고가 아니면 400 INVALID_SUPPLY_WAREHOUSE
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
 * - 보낸 항목만 바뀜
 * - 공급 중인 활성 지점이 있는 창고 비활성화 시 409 WAREHOUSE_IN_USE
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
