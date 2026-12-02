import type { ReactNode, SyntheticEvent } from 'react'
import { Link } from 'react-router'
import { formatNumber } from '@/shared/lib/format'

// 셀 안의 링크나 버튼을 눌렀을 때 행 클릭(행 선택)까지 같이 일어나지 않게 막는다
const stop = (event: SyntheticEvent) => event.stopPropagation()

/** 다른 화면으로 가는 링크 (주문번호, SKU 등) */
export function CellLink({
  to,
  children,
}: {
  to: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      onClick={stop}
      className="text-blueD tabular-nums hover:underline"
    >
      {children}
    </Link>
  )
}

const NUMBER_TONE_CLASS = {
  red: 'font-medium text-red-fg',
  green: 'font-medium text-green-fg',
  blue: 'font-medium text-blueD',
} as const

/** 쉼표를 넣은 숫자, 강조 필요하면 tone (부족 수량은 빨강 등) */
export function CellNumber({
  value,
  tone,
}: {
  value: number
  tone?: keyof typeof NUMBER_TONE_CLASS
}) {
  return (
    <span className={tone ? NUMBER_TONE_CLASS[tone] : undefined}>
      {formatNumber(value)}
    </span>
  )
}

/** 주 값과 회색 보조 값을 한 줄에 (예: PO-2026-0089 11-28 입고 예정) */
export function CellTwo({
  main,
  sub,
  subTone,
}: {
  main: ReactNode
  sub: ReactNode
  subTone?: 'red'
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {main}
      <span
        className={`text-caption ${subTone === 'red' ? 'text-red-fg' : 'text-sub'}`}
      >
        {sub}
      </span>
    </span>
  )
}

/** 행 안의 작은 버튼 묶음 (승인,거절 등) - 버튼 눌러도 행이 선택되지 않음 */
export function CellActions({ children }: { children: ReactNode }) {
  return (
    // div가 클릭을 받는 것이 아니라 안쪽 버튼의 클릭이 행까지 올라가지 않게 막기만 한다
    <div
      onClick={stop}
      onKeyDown={stop}
      className="inline-flex items-center gap-1.5"
    >
      {children}
    </div>
  )
}
