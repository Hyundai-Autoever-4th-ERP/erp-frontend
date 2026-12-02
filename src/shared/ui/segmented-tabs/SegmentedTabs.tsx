import { formatNumber } from '@/shared/lib/format'

export type SegmentedTabItem<V extends string> = {
  value: V
  label: string
  /** 탭 옆 건수 (예: 승인 대기 11) */
  count?: number
}

type SegmentedTabsProps<V extends string> = {
  items: SegmentedTabItem<V>[]
  value: V
  onChange: (value: V) => void
}

/**
 * 상태 탭: 목록을 상태별로 나눠 보는 탭
 * - 선택한 값은 화면이 들고 있고, 바뀌면 조회 조건으로 쓴다
 * - <V>: 탭 값의 종류를 화면에서 정한다 (예: 'ALL' | 'PENDING') - 없는 값을 넘기면 타입 오류
 */
export function SegmentedTabs<V extends string>({
  items,
  value,
  onChange,
}: SegmentedTabsProps<V>) {
  return (
    <div
      role="group"
      className="inline-flex w-fit shrink-0 items-center gap-0.5 rounded-ctl bg-fog p-0.75"
    >
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={`inline-flex items-center gap-1.5 rounded-badge px-3 py-1.5 text-body whitespace-nowrap ${active ? 'bg-caard font-medium text-ink shadow-sm' : 'text-sub hover:text-ink'}`}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={`text-caption font-normal tabular-nums ${active ? 'text-blueD' : 'text-ter'}`}
              >
                {formatNumber(item.count)}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
