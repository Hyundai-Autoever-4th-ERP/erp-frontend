import { formatNumber } from '@/shared/lib/format'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'

type KpiCardProps = {
  label: string
  /** 아직 불러오는 중이면 비워 둠 (-로 보임) */
  value?: number
  /** 숫자 뒤 작은 회색 글자 (예: 건, / 41 SKU), 숫자가 없으면 숨김 */
  unit?: string
  /**
   * 숫자 색
   * - red: 0보다 클 때 문제인 숫자 (부족, 무재고), 0이면 넘기지 않아 기본색
   */
  valueTone?: 'red'
  /** 숫자 아래 작은 설명 */
  sub?: string
  /**
   * 설명 글자 색
   * - red: 납기 지연 등 주의가 필요한 숫자
   * - blue: 처리할 일이 있는 숫자 (승인 대기 등)
   */
  tone?: 'red' | 'blue'
  /** 설명 앞 아이콘 (예: 지연의 경고 표시) */
  subIcon?: IconName
  /** 있으면 카드를 누를 수 있음 (예: 누르면 그 상태로 표 필터) */
  onClick?: () => void
  /** 카드의 조건이 지금 표에 적용됨 (파란 테두리와 옅은 파란 바탕) */
  active?: boolean
  /** 오른쪽 위 화살표: 누르면 다른 화면으로 이동하는 카드 (표를 거르는 카드는 넘기지 않음) */
  arrow?: boolean
}

/**
 * KPI 카드: 이름, 큰 숫자, 아래 설명
 * - 여러 장을 grid로 나란히 놓고 씀, 너비는 놓이는 화면이 정함
 * - onClick이 있으면 버튼으로 그림 (키보드로도 누를 수 있게), 마우스를 올리면 테두리가 진해짐
 * - 선택(active)은 파란 테두리와 바탕, 키보드 초점은 카드 바깥의 파란 링으로 서로 구분
 */
export function KpiCard({
  label,
  value,
  unit,
  valueTone,
  sub,
  tone,
  subIcon,
  onClick,
  active = false,
  arrow = false,
}: KpiCardProps) {
  const className = `flex flex-col gap-1.5 rounded-card border px-4 py-3.5 text-left ${active ? 'border-blue bg-tint ring-1 ring-blue' : 'border-line bg-card'}`
  const content = (
    <>
      <span className="flex items-center justify-between gap-2 text-label font-medium text-sub">
        {label}
        {arrow && <Icon name="chevRight" size={14} className="shrink-0" />}
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={`font-kpi text-kpi tabular-nums ${valueTone === 'red' ? 'text-red-fg' : 'text-ink'}`}
        >
          {value === undefined ? '-' : formatNumber(value)}
        </span>
        {unit && value !== undefined && (
          <span className="text-body text-sub">{unit}</span>
        )}
      </span>
      {sub && (
        <span
          className={`flex items-center gap-1 text-caption ${tone === 'red' ? 'font-medium text-red-fg' : tone === 'blue' ? 'font-medium text-blueD' : 'text-sub'}`}
        >
          {subIcon && <Icon name={subIcon} size={13} className="shrink-0" />}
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
      // 이동하는 카드는 켜고 끄는 버튼이 아니라서 눌림 상태를 알리지 않음
      aria-pressed={arrow ? undefined : active}
      className={`${className} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${active ? '' : 'hover:border-ctlLine hover:bg-hover'}`}
    >
      {content}
    </button>
  )
}
