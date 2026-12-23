import { formatNumber } from '@/shared/lib/format'

type KpiCardProps = {
  label: string
  /** 아직 불러오는 중이면 비워 둠 (-로 보임) */
  value?: number
  /** 숫자 아래 작은 설명 */
  sub?: string
  /**
   * 설명 글자 색
   * - red: 납기 지연 등 주의가 필요한 숫자
   * - blue: 처리할 일이 있는 숫자 (승인 대기 등)
   */
  tone?: 'red' | 'blue'
  /** 있으면 카드를 누를 수 있음 (예: 누르면 그 상태로 표 필터) */
  onClick?: () => void
  /** 카드의 조건이 지금 표에 적용됨 (파란 테두리와 옅은 파란 바탕) */
  active?: boolean
}

/**
 * KPI 카드: 이름, 큰 숫자, 아래 설명
 * - 여러 장을 grid로 나란히 놓고 씀, 너비는 놓이는 화면이 정함
 * - onClick이 있으면 버튼으로 그림 (키보드로도 누를 수 있게)
 * - 선택(active)은 파란 테두리와 바탕, 키보드 초점은 카드 바깥의 파란 링으로 서로 구분
 */
export function KpiCard({
  label,
  value,
  sub,
  tone,
  onClick,
  active = false,
}: KpiCardProps) {
  const className = `flex flex-col gap-1.5 rounded-card border px-4 py-3.5 text-left ${active ? 'border-blue bg-tint ring-1 ring-blue' : 'border-line bg-card'}`
  const content = (
    <>
      <span className="text-label font-medium text-sub">{label}</span>
      <span className="font-kpi text-kpi text-ink tabular-nums">
        {value === undefined ? '-' : formatNumber(value)}
      </span>
      {sub && (
        <span
          className={`text-caption ${tone === 'red' ? 'font-medium text-red-fg' : tone === 'blue' ? 'font-medium text-blueD' : 'text-sub'}`}
        >
          {sub}
        </span>
      )}
    </>
  )

  if (!onClick) return <div className={className}>{content}</div>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${className} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${active ? '' : 'hover:bg-hover'}`}
    >
      {content}
    </button>
  )
}
