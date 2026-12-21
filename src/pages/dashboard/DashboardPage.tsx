// DA-01 본사 대시보드 (ADMIN, HQ_MANAGER, HQ_STAFF, 지점 사용자는 메뉴와 주소 모두 막힘)

import { useState } from 'react'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { toDateString } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button/Button'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { ActivityChart } from './chart/ActivityChart'
import { StatusDistribution } from './chart/StatusDistribution'
import { DashboardLinks } from './DashboardLinks'
import { DASHBOARD_QUERY_KEYS } from './dashboardQueries'
import { KpiSection } from './kpi/KpiSection'
import { TodoSection } from './todo/TodoSection'

// 마지막 업데이트 표시 (예: 2026-12-19 15:04)
const formatUpdatedAt = (date: Date) =>
  `${toDateString(date)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

/**
 * 영역마다 자기 데이터를 따로 불러서, 한 영역이 실패해도 나머지는 그대로 보임
 * - 새 영역을 넣으려면 영역 파일을 만들고 아래에 한 줄, 새 도메인이면 dashboardQueries의 새로고침 대상에도 추가
 */
export function DashboardPage() {
  const queryClient = useQueryClient()
  const [updatedAt, setUpdatedAt] = useState(() => new Date())
  const fetching = useIsFetching() > 0

  const refresh = async () => {
    await Promise.all(
      DASHBOARD_QUERY_KEYS.map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
    setUpdatedAt(new Date())
  }

  return (
    <>
      <PageHeader
        title="본사 대시보드"
        description="재고, 구매, 발주 현황과 바로 처리할 일을 한 화면에서 봅니다."
        actions={
          <>
            <span className="text-caption text-sub">
              마지막 업데이트 {formatUpdatedAt(updatedAt)}
            </span>
            <Button
              icon="refresh"
              busy={fetching}
              onClick={() => void refresh()}
            >
              새로고침
            </Button>
          </>
        }
      />

      <KpiSection />

      {/* 넓으면 할 일과 차트를 옆으로, 1280px보다 좁으면 위아래로 */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <TodoSection className="min-w-0" />
        <ActivityChart />
      </div>

      <StatusDistribution />

      <DashboardLinks />
    </>
  )
}
