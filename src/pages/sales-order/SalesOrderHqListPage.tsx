// SO-01 발주 요청 - 본사 목록 (ADMIN, HQ_MANAGER, HQ_STAFF, 전체 지점)
import { SalesOrderList } from './SalesOrderList'

export function SalesOrderHqListPage() {
  return <SalesOrderList scope="hq" />
}
