import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'

type CardProps = {
  title?: string
  /** 제목 옆에 붙는 요소 (상태 배지 등) */
  badges?: ReactNode
  /** 제목 줄 오른쪽 자리, 글자 넘기면 회색 작은 글씨, 버튼이나 선택 상자 그대로 */
  right?: ReactNode
  /** 넘기면 오른쪽 끝에 닫기 버튼 생성 */
  onClose?: () => void
  /** 너비 지정용 */
  className?: string
  children: ReactNode
}

/**
 * 카드: 흰 바탕에 테두리, 제목 줄과 내용
 * - 제목이 없으면 제목 줄을 그리지 않음
 * - 너비는 카드가 정하지 않고 놓이는 화면이 className으로 정함
 */
export function Card({
  title,
  badges,
  right,
  onClose,
  className = '',
  children,
}: CardProps) {
  const hasHeader = title || right || onClose

  return (
    <section
      className={`flex flex-col gap-3.5 rounded-card border border-line bg-card p-5 ${className}`}
    >
      {hasHeader && (
        <div className="flex min-h-7 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {title && <h2 className="text-title-card text-ink">{title}</h2>}
            {badges}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {typeof right === 'string' ? (
              <span className="text-caption text-sub">{right}</span>
            ) : (
              right
            )}
            {onClose && (
              <button
                type="button"
                aria-label="닫기"
                onClick={onClose}
                className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog"
              >
                <Icon name="x" size={16} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      )}
      {children}
    </section>
  )
}
