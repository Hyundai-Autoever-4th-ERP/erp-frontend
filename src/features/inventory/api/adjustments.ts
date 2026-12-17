import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { AdjustmentInput, AdjustmentResult } from '../model/types'
import { stockKeys } from './stocks'

/**
 * 재고 조정 (POST /api/inventory/adjustments)
 * - 처음 반영이면 201, 같은 요청 키의 재요청이면 처음 결과를 200으로 돌려줌
 * - 409 STOCK_CHANGED: 화면의 현재 재고와 서버 값이 다름 (다른 사용자가 먼저 바꿈)
 * - 409 ADJUSTMENT_KEY_CONFLICT: 같은 요청 키로 다른 내용을 보냄
 * - 400 INVALID_ADJUSTED_STOCK: 조정 후 재고가 예약 수량보다 적음
 */
export function adjustStock(input: AdjustmentInput) {
  return api.post<AdjustmentResult>('/inventory/adjustments', input)
}

/** 재고 조정 - 성공하면 재고 목록, KPI, 부품 상세를 다시 불러옴 */
export function useAdjustStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: adjustStock,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: stockKeys.all }),
  })
}
