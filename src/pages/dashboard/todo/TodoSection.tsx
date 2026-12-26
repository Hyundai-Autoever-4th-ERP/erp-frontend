import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { formatNumber } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { Icon } from '@/shared/ui/icon/Icon'
import { Notice } from '@/shared/ui/notice/Notice'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'
import { useTodoTabs, type TodoTabKey } from './todoTabs'
import { UrgentBadge } from '@/features/sales/ui/UrgentBadge'

/**
 * 할 일 카드: 승인 대기, 출고 대기, 도착 지연 탭
 * - 처음에는 건수가 있는 첫 탭 (승인 대기가 0건이면 다음 탭), 고른 뒤에는 고른 탭 유지
 * - 줄을 누르면 상세, 아래 링크로 전체 목록
 * - 탭마다 줄 수가 달라도 카드 높이는 고정 (옆 최근 7일 카드와 맞춤), 넘치는 줄은 목록 안에서 스크롤
 */
export function TodoSection({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  const { data: warehouses = [] } = useWarehouses()
  const branchName = (code: string) =>
    warehouses.find((warehouse) => warehouse.code === code)?.name ?? code
  const tabs = useTodoTabs(branchName)
  const [picked, setPicked] = useState<TodoTabKey>()

  const loaded = tabs.every((tab) => tab.count !== undefined || tab.isError)
  const firstWithItems = loaded
    ? tabs.find((tab) => (tab.count ?? 0) > 0)?.key
    : undefined
  const activeKey = picked ?? firstWithItems ?? tabs[0].key
  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0]
  const total = tabs.every((tab) => tab.count !== undefined)
    ? tabs.reduce((sum, tab) => sum + (tab.count ?? 0), 0)
    : undefined

  return (
    <Card
      title="할 일"
      className={`h-100 ${className}`}
      right={total === undefined ? undefined : `총 ${formatNumber(total)}건`}
    >
      <SegmentedTabs
        items={tabs.map((tab) => ({
          value: tab.key,
          label: tab.label,
          count: tab.count,
        }))}
        value={active.key}
        onChange={setPicked}
      />

      {active.isError ? (
        <Notice
          tone="danger"
          action={
            <Button size="sm" onClick={active.refetch}>
              다시 시도
            </Button>
          }
        >
          {active.label} 목록을 불러오지 못했습니다.
        </Notice>
      ) : active.isPending ? (
        <p className="py-10 text-center text-body text-sub">
          불러오는 중입니다.
        </p>
      ) : active.rows.length === 0 ? (
        <p className="py-10 text-center text-body text-sub">
          처리할 항목이 없습니다.
        </p>
      ) : (
        // 카드 폭이 좁으면 (32rem 미만) 줄마다 두 줄: 번호와 시각 / 지점, 긴급, 품목
        <ul className="@container flex min-h-0 flex-col divide-y divide-line overflow-y-auto border-y border-line">
          {active.rows.map((row) => (
            <li key={row.key}>
              <button
                type="button"
                onClick={() => navigate(row.to)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto_14px] items-center gap-x-3 gap-y-1 px-2 py-2.5 text-left hover:bg-hover @lg:grid-cols-[148px_minmax(0,1fr)_auto_14px]"
              >
                <span className="order-1 flex min-w-0 items-center gap-1.5 text-body font-medium text-ink">
                  {active.key === 'delayed' && (
                    <Badge tone={row.kind === '구매' ? 'gray' : 'blue'}>
                      {row.kind}
                    </Badge>
                  )}
                  <span className="truncate">{row.number}</span>
                </span>
                {/* 지점과 긴급을 한 칸으로 묶고 최소 폭을 줘서, 줄마다 품목 요약이 같은 자리에서 시작 */}
                <span className="order-4 col-span-2 flex min-w-0 items-center gap-3 @lg:order-2 @lg:col-span-1">
                  <span className="flex max-w-[55%] shrink-0 items-center gap-1.5 @lg:min-w-36">
                    <span className="truncate text-body text-text">
                      {row.place}
                    </span>
                    {row.urgent && <UrgentBadge />}
                  </span>
                  <span className="truncate text-caption text-sub">
                    {row.summary}
                  </span>
                </span>
                <span
                  className={`order-2 text-caption whitespace-nowrap @lg:order-3 ${row.late ? 'font-medium text-red-fg' : 'text-sub'}`}
                >
                  {row.when}
                </span>
                <Icon
                  name="chevRight"
                  size={14}
                  className="order-3 row-span-2 text-ter @lg:order-4 @lg:row-span-1"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex justify-end gap-3">
        {active.links.map((link) => (
          <Button
            key={link.to}
            variant="link"
            onClick={() => navigate(link.to)}
          >
            {link.label}
          </Button>
        ))}
      </div>
    </Card>
  )
}
