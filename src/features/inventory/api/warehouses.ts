import {
  useQuery,
  useMutation,
  useQueryClient,
  QueryClient,
} from '@tanstack/react-query'
import { ApiError } from '@/shared/api/client'
import { MOCK_WAREHOUSES } from './mockWarehouses'
import type { CreateWarehouseInput, Warehouse } from '../model/types'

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

/** 창고 등록 (POST /api/inventory/warehouses)
 * 지금은 임시 데이터에 추가, 백엔드와 동일 규칙으로 오류 던지기
 * 연동 이슈 발급 이후 api.post<Warehouse>('/inventory/warehouses', input) 한 줄로 변경 예정임
 */
export async function createWarehouse(
  input: CreateWarehouseInput,
): Promise<Warehouse> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  if (MOCK_WAREHOUSES.some((warehouse) => warehouse.code === input.code)) {
    throw new ApiError(
      'DUPLICATE_WAREHOUSE_CODE',
      '이미 사용 중인 창고 코드입니다.',
      409,
    )
  }
  // 본사는 공급 창고가 없어야 하고, 지점은 활성 본사 창고만 고를 수 있음
  const supply = MOCK_WAREHOUSES.find(
    (warehouse) => warehouse.code === input.supplyWarehouseCode,
  )
  const validSupply =
    input.type === 'HQ'
      ? input.supplyWarehouseCode === null
      : supply?.type === 'HQ' && supply.active
  if (!validSupply) {
    throw new ApiError(
      'INVALID_SUPPLY_WAREHOUSE',
      '공급 창고 지정이 올바르지 않습니다.',
      400,
    )
  }
  const warehouse: Warehouse = {
    id: MOCK_WAREHOUSES.length + 1,
    ...input,
    active: true,
  }
  MOCK_WAREHOUSES.push(warehouse)
  return warehouse
}

/** 창고 등록 - 성공하면 창고 목록 다시 불러옴 */
export function useCreateWarehouse() {
  const QueryClient = useQueryClient()
  return useMutation({
    mutationFn: createWarehouse,
    onSuccess: () =>
      QueryClient.invalidateQueries({ queryKey: warehouseKeys.all }),
  })
}
