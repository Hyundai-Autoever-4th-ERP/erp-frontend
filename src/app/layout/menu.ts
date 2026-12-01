// 메뉴 목록 (데이터)

import type { IconName } from '@/shared/ui/icon/icons'

export type MenuItem = {
  label: string
  to: string
  icon: IconName
  /**
   * true면 주소가 정확히 같을 때만 선택 표시한다.
   * 다른 메뉴 경로의 앞부분인 경우에만 쓴다 (예: /inventory ⊂ /inventory/history).
   */
  end?: boolean
}

export type MenuGroup = {
  label: string
  items: MenuItem[]
}

// Figma 시안 기준 전체 메뉴 - 역할별 메뉴는 Sidebar에서 access.ts 로 필터링
export const MENU: MenuGroup[] = [
  {
    label: '개요',
    items: [{ label: '대시보드', to: '/dashboard', icon: 'grid' }],
  },
  {
    label: '마스터',
    items: [
      { label: '부품 마스터', to: '/items', icon: 'package' },
      { label: '창고 관리', to: '/warehouses', icon: 'warehouse' },
    ],
  },
  {
    label: '재고',
    items: [
      { label: '재고 조회', to: '/inventory', icon: 'layers', end: true },
      { label: '재고 이력', to: '/inventory/history', icon: 'history' },
    ],
  },
  {
    label: '거래',
    items: [
      { label: '구매주문(PO)', to: '/purchase-orders', icon: 'cart' },
      { label: '공급사', to: '/suppliers', icon: 'building' },
      { label: '발주요청(SO)', to: '/sales-orders', icon: 'truck' },
    ],
  },
  {
    label: '관리',
    items: [{ label: '사용자 관리', to: '/users', icon: 'users' }],
  },
]

// 주소에 해당하는 메뉴 이름, 상세 주소(/purchase-order/89)는 앞부분이 가장 길게 맞는 메뉴로 찾기
export function findMenuLabel(pathname: string) {
  const match = MENU.flatMap((group) => group.items)
    .filter(
      (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
    )
    .sort((a, b) => b.to.length - a.to.length)[0]
  return match?.label
}
