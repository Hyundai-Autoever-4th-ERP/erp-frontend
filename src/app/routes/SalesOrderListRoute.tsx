import { SalesOrderBranchListPage } from '@/pages/sales-order/SalesOrderBranchListPage'
import { SalesOrderHqListPage } from '@/pages/sales-order/SalesOrderHqListPage'
import { isBranchRole } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'

/**
 * /sales-orders 하나에 두 개의 화면, 같은 자원을 보는 사람만 다르게
 * 지점은 자기 지점 목록, 본사와 ADMIN은 전체 목록 조회 가능
 */

export function SalesOrderListRoute() {
  const role = useSessionStore((state) => state.user?.role)
  if (role && isBranchRole(role)) return <SalesOrderBranchListPage />
  return <SalesOrderHqListPage />
}
