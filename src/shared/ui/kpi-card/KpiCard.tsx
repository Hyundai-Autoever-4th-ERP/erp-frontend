import { formatNumber } from '@/shared/lib/format'

type KpiCardProps = {
  label: string
  /** 아직 불러오는 중이면 비워 둠 (-로 보임) */
  value?: number
  /** 숫자 아래 작은 설명 */
  sub?: string
  /** red면 설명을 빨간색으로 (납기 지연 등의 주의가 필요한 숫자의 경우) */
  tone?: 'red'
}

/**
 * KPI 카드: 이름, 큰 숫자, 아래 설명
 * - 여러 장을 grid로 나란히 놓고 씀, 너비는 놓이는 화면이 정함
 */
export function KpiCard({ label, value, sub, tone }: KpiCardProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-card border border-line bg-card px-4 py-3.5">
      <span className="text-label font-medium text-sub">{label}</span>
      <span className="font-kpi text-kpi text-ink tabular-nums">
        {value === undefined ? '-' : formatNumber(value)}
      </span>
      {sub && (
        <span
          className={`text-caption ${tone === 'red' ? 'font-medium text-red-fg' : 'text-sub'}`}
        >
          {sub}
        </span>
      )}
    </div>
  )
}
