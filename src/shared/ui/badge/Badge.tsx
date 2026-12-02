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

type BadgeProps = {
  tone?: BadgeTone
  children: ReactNode
}

/**
 * 상태 배지 (Figma badge): 승인 대기, 재고 부족 같은 짧은 상태 표시
 * 어떤 상태에 따라 어떤 색을 쓸지는 각 도메인에서 정한다
 */
export function Badge({ tone = 'gray', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-badge px-2 py-0.5 text-label whitespace-nowrap ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  )
}
