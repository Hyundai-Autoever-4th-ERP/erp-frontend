// SO-04 발주 요청 - 지점 목록 (BRANCH_MANAGER, BRANCH_STAFF, 자기 지점만)

import { SalesOrderList } from './SalesOrderList'

export function SalesOrderBranchListPage() {
  return <SalesOrderList scope="branch" />
}
