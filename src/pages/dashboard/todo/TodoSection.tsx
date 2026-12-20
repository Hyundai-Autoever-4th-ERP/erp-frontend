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

/**
 * 할 일 카드: 승인 대기, 출고 대기, 도착 지연 탭
 * - 처음에는 건수가 있는 첫 탭 (승인 대기가 0건이면 다음 탭), 고른 뒤에는 고른 탭 유지
 * - 줄을 누르면 상세, 아래 링크로 전체 목록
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
      className={className}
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
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {active.rows.map((row) => (
            <li key={row.key}>
              <button
                type="button"
                onClick={() => navigate(row.to)}
                className="grid w-full grid-cols-[148px_minmax(0,1fr)_minmax(0,1.4fr)_auto_16px] items-center gap-3 px-2 py-2.5 text-left hover:bg-hover"
              >
                <span className="flex items-center gap-1.5 text-body font-medium text-ink">
                  {active.key === 'delayed' && (
                    <Badge tone={row.kind === '구매' ? 'gray' : 'blue'}>
                      {row.kind}
                    </Badge>
                  )}
                  <span className="truncate">{row.number}</span>
                </span>
                <span className="truncate text-body text-text">
                  {row.place}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-caption text-sub">
                  {row.urgent && <Badge tone="red">긴급</Badge>}
                  <span className="truncate">{row.summary}</span>
                </span>
                <span
                  className={`text-caption whitespace-nowrap ${row.late ? 'font-medium text-red-fg' : 'text-sub'}`}
                >
                  {row.when}
                </span>
                <Icon name="chevRight" size={14} className="text-ter" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-3">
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
