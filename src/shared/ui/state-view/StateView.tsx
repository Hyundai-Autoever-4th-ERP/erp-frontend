import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'

type StateTone = 'neutral' | 'blue' | 'green' | 'amber' | 'red'

// 클래스 이름을 문자열로 다 적어 둔다. `bg-${tone}-bg`처럼 조합하면
// Tailwind가 코드에서 클래스를 찾지 못해 CSS를 만들지 않는다

const TONE_CLASS: Record<StateTone, string> = {
  neutral: 'bg-fog text-sub',
  blue: 'bg-blue-bg text-blue-fg',
  green: 'bg-green-bg text-green-fg',
  amber: 'bg-amber-bg text-amber-fg',
  red: 'bg-red-bg text-red-fg',
}

type StateViewProps = {
  icon?: IconName
  tone?: StateTone
  title: string
  description?: ReactNode
  /** 오류 코드와 발생 시각, 사용자가 문의할 때 그대로 부를 수 있도록 보여줌 */
  code?: string
  actions?: ReactNode
}

/**
 * 빈 결과, 오류, 권한 없음 화면이 함께 쓰는 틀
 * 아이콘, 제목, 설명, 오류 코드, 버튼 순서로 가운데 정렬
 */
export function StateView({
  icon = 'inbox',
  tone = 'neutral',
  title,
  description,
  code,
  actions,
}: StateViewProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-line bg-card px-6 py-14 text-center">
      <span
        className={`flex size-14 items-center justify-center rounded-pill ${TONE_CLASS[tone]}`}
      >
        <Icon name={icon} size={26} />
      </span>
      <h2 className="text-title-modal text-ink">{title}</h2>
      {description && (
        <p className="max-w-130 text-body break-keep text-sub">{description}</p>
      )}
      {code && <p className="text-caption text-ter tabular-nums">{code}</p>}
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
