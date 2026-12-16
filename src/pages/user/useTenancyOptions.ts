import { useWarehouses } from '@/features/inventory/api/warehouses'
import type { TenancyOption, User } from '@/features/user/model/types'

/**
 * 사용자 목록, 상세가 함께 쓰는 소속 정보 (지점 소속은 지점 코드 = 창고 코드)
 * - tenancyOptions: 사용자 추가, 수정의 소속 선택지 (본사 + 활성 지점)
 * - tenancyLabel: 소속 코드를 이름으로 (본사, 창고 이름, 못 찾으면 코드 그대로)
 */
export function useTenancyOptions() {
  const { data: warehouses = [] } = useWarehouses()

  const tenancyOptions: TenancyOption[] = [
    { value: 'HQ', label: '본사', type: 'HQ' },
    ...warehouses
      .filter((warehouse) => warehouse.type === 'BRANCH' && warehouse.active)
      .map((warehouse) => ({
        value: warehouse.code,
        label: warehouse.name,
        type: 'BRANCH' as const,
      })),
  ]
  const tenancyLabel = (user: User) =>
    user.tenancyType === 'HQ'
      ? '본사'
      : (warehouses.find((warehouse) => warehouse.code === user.tenancyCode)
          ?.name ?? user.tenancyCode)

  return { tenancyOptions, tenancyLabel }
}
