import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ItemListParams, ItemPage } from '../model/types'
import { MOCK_ITEMS } from './mockItems'

/** 부품 쿼리 키 - 등록, 수정 뒤 목록을 다시 불러올 때 이 키로 찾는다 */
export const itemKeys = {
  all: ['items'] as const,
  list: (params: ItemListParams) => ['items', 'list', params] as const,
}

/**
 * 부품 목록 조회 (GET /api/v1/items)
 * 지금은 임시 데이터를 백엔드와 동일한 규칙으로 걸러서 반환함
 * 연동 이슈 발급되면 api.get<ItemPage>('/v1/items', params) 한 줄로 변경할 예정임
 */
export async function getItems(params: ItemListParams): Promise<ItemPage> {
  // 실제 요청처럼 잠시 기다림 (로딩 표시 확인용)
  await new Promise((resolve) => setTimeout(resolve, 300))

  const keyword = params.q?.trim().toLowerCase() ?? ''
  const filtered = MOCK_ITEMS.filter(
    (item) =>
      (keyword === '' ||
        item.sku.toLowerCase().includes(keyword) ||
        item.name.toLowerCase().includes(keyword)) &&
      (params.category === undefined || item.category === params.category) &&
      (params.active === undefined || item.active === params.active),
  ).sort((a, b) => a.sku.localeCompare(b.sku))

  const start = params.page * params.size
  return {
    content: filtered.slice(start, start + params.size),
    page: params.page,
    size: params.size,
    totalElements: filtered.length,
    totalPages: Math.ceil(filtered.length / params.size),
  }
}

/** 부품 목록 쿼리 - 조건 변경되어도 새 결과가 나올 때까지 이전 목록 보여줌 */
export function useItems(params: ItemListParams) {
  return useQuery({
    queryKey: itemKeys.list(params),
    queryFn: () => getItems(params),
    placeholderData: keepPreviousData,
  })
}
