import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ApiError } from '@/shared/api/client'
import type {
  CreateItemInput,
  Item,
  ItemListParams,
  ItemPage,
  UpdateItemInput,
} from '../model/types'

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

/**
 * 부품 등록 (POST /api/v1/items)
 * 지금은 임시 데이터에 추가함, 같은 SKU에 있으면 백엔드와 같은 DUPLICATE_SKU 오류 던짐
 * 연동 이슈 발급 시 api.post<Item>('/v1/items', input) 한 줄로 변경 예정
 */
export async function createItem(input: CreateItemInput): Promise<Item> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  if (MOCK_ITEMS.some((item) => item.sku === input.sku)) {
    throw new ApiError('DUPLICATE_SKU', '이미 등록된 SKU입니다.', 409)
  }
  const item: Item = { id: MOCK_ITEMS.length + 1, ...input, active: true }
  MOCK_ITEMS.push(item)
  return item
}

/** 부품 등록 - 성공하면 부품 목록을 다시 불러옴 */
export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    // 조회는 useQuery, 등록/수정은 useMutation
    mutationFn: createItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  })
}

/**
 * 부품 수정 (PATCH /api/v1/items/{sku}) - 비활성화는 { active: false }
 * 지금은 임시 데이터를 바꿈, SKU가 없으면 백엔드와 같은 ITEM_NOT_FOUND 오류 던짐
 * 연동 이슈 발급되면 api.patch<Item>(`/v1/items/${encodeURIComponent(sku)}`, input) 한 줄로 변경 예정
 */
export async function updateItem(
  sku: string,
  input: UpdateItemInput,
): Promise<Item> {
  await new Promise((resolve) => setTimeout(resolve, 300))

  const index = MOCK_ITEMS.findIndex((item) => item.sku === sku)
  if (index === -1) {
    throw new ApiError('ITEM_NOT_FOUND', '해당 SKU의 부품이 없습니다.', 404)
  }
  const item: Item = { ...MOCK_ITEMS[index], ...input }
  MOCK_ITEMS[index] = item
  return item
}

/** 부품 수정 - 성공하면 부품 목록을 다시 불러옴 */
export function useUpdateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sku, input }: { sku: string; input: UpdateItemInput }) =>
      updateItem(sku, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  })
}
