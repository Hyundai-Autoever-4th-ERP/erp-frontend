import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  CreateItemInput,
  Item,
  ItemCatalogDetail,
  ItemListParams,
  ItemPage,
  PriceChange,
  UpdateItemInput,
} from '../model/types'

/** 부품 쿼리 키 - 등록, 수정 뒤 목록을 다시 불러올 때 이 키로 찾는다 (모두 items로 시작해서 all로 상세까지 함께 새로 고침) */
export const itemKeys = {
  all: ['items'] as const,
  list: (params: ItemListParams) => ['items', 'list', params] as const,
  detail: (sku: string) => ['items', 'detail', sku] as const,
  priceHistory: (sku: string) => ['items', 'detail', sku, 'prices'] as const,
  catalog: (sku: string) => ['items', 'detail', sku, 'catalog'] as const,
}

/**
 * 부품 목록 조회 (GET /api/v1/items)
 * - 검색, 분류, 상태, 쪽 나누기는 서버가 처리
 * - size는 최대 100 (넘으면 400 INVALID_REQUEST)
 */
export function getItems(params: ItemListParams) {
  return api.get<ItemPage>('/v1/items', params)
}

/**
 * 부품 목록 쿼리 - 조건 변경되어도 새 결과가 나올 때까지 이전 목록 보여줌
 * - enabled: false면 조회하지 않음 (조회 조건이 아직 준비되지 않았을 때)
 */
export function useItems(
  params: ItemListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: itemKeys.list(params),
    queryFn: () => getItems(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/**
 * 상태 탭 건수 (전체, 활성, 비활성) - 같은 검색어와 분류로 한 건씩만 받아 totalElements를 씀
 * - 목록과 같은 키 아래라 등록, 수정, 비활성화 뒤 함께 다시 불러옴
 */
export function useItemCounts(q?: string, category?: string) {
  const results = useQueries({
    queries: [undefined, true, false].map((active) => {
      const params = { q, category, active, page: 0, size: 1 }
      return {
        queryKey: itemKeys.list(params),
        queryFn: () => getItems(params),
      }
    }),
  })
  const [all, active, inactive] = results.map(
    (result) => result.data?.totalElements,
  )
  return { all, active, inactive }
}

/**
 * 부품 등록 (POST /api/v1/items)
 * - 동일한 SKU 있으면 409 DUPLICATE_SKU
 */
export function createItem(input: CreateItemInput) {
  return api.post<Item>('/v1/items', input)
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
 * - SKU가 없으면 404 ITEM_NOT_FOUND
 */
export function updateItem(sku: string, input: UpdateItemInput) {
  return api.patch<Item>(`/v1/items/${encodeURIComponent(sku)}`, input)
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

/**
 * 부품 상세 (GET /api/v1/items/{sku}) - 비활성 부품도 조회됨
 * - SKU가 없으면 404 ITEM_NOT_FOUND
 */
export function getItem(sku: string) {
  return api.get<Item>(`/v1/items/${encodeURIComponent(sku)}`)
}

export function useItem(sku: string) {
  return useQuery({
    queryKey: itemKeys.detail(sku),
    queryFn: () => getItem(sku),
  })
}

/** 단가 변경 이력 (GET /api/v1/items/{sku}/price-history, 최신순) */
export function getItemPriceHistory(sku: string) {
  return api.get<PriceChange[]>(
    `/v1/items/${encodeURIComponent(sku)}/price-history`,
  )
}

export function useItemPriceHistory(sku: string) {
  return useQuery({
    queryKey: itemKeys.priceHistory(sku),
    queryFn: () => getItemPriceHistory(sku),
  })
}

/** 제조사, 호환 차종, 단위 환산 (GET /api/v1/items/{sku}/catalog-details) */
export function getItemCatalog(sku: string) {
  return api.get<ItemCatalogDetail>(
    `/v1/items/${encodeURIComponent(sku)}/catalog-details`,
  )
}

export function useItemCatalog(sku: string) {
  return useQuery({
    queryKey: itemKeys.catalog(sku),
    queryFn: () => getItemCatalog(sku),
  })
}
