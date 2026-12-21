import type { ReactNode } from 'react'

export type BadgeTone = 'blue' | 'green' | 'amber' | 'red' | 'gray'

// 상태 색은 배경과 글자가 한 쌍
const TONE_CLASS: Record<BadgeTone, string> = {
  blue: 'bg-blue-bg text-blue-fg',
  green: 'bg-green-bg text-green-fg',
  amber: 'bg-amber-bg text-amber-fg',
  red: 'bg-red-bg text-red-fg',
  gray: 'bg-gray-bg text-gray-fg',
}

// 테두리 배지: 상태가 아닌 표시 (긴급 등)를 상태 배지와 구분할 때
const OUTLINE_CLASS: Record<BadgeTone, string> = {
  blue: 'border border-tintLine bg-card text-blue-fg',
  green: 'border border-line bg-card text-green-fg',
  amber: 'border border-line bg-card text-amber-fg',
  red: 'border border-redLine bg-card text-red-fg',
  gray: 'border border-line bg-card text-gray-fg',
}

type BadgeProps = {
  tone?: BadgeTone
  /** solid: 상태 배지 (기본), outline: 상태가 아닌 표시 (긴급 등) */
  variant?: 'solid' | 'outline'
  children: ReactNode
}

/**
 * 상태 배지 (Figma badge): 승인 대기, 재고 부족 같은 짧은 상태 표시
 * 어떤 상태에 따라 어떤 색을 쓸지는 각 도메인에서 정한다
 */
export function Badge({
  tone = 'gray',
  variant = 'solid',
  children,
}: BadgeProps) {
  // 테두리 배지는 1px 테두리만큼 안쪽 여백을 줄여 높이를 맞춤
  const toneClass =
    variant === 'outline'
      ? `${OUTLINE_CLASS[tone]} px-1.75 py-px`
      : `${TONE_CLASS[tone]} px-2 py-0.5`
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-badge text-label whitespace-nowrap ${toneClass}`}
    >
      {children}
    </span>
  )
}
