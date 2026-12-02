import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'

type NoticeTone = 'info' | 'warn' | 'danger' | 'success'

// 종류별 색과 아이콘 - 클래스는 조합하지 않고 통째로 적기
const TONE_STYLE: Record<
  NoticeTone,
  { box: string; icon: IconName; text: string }
> = {
  info: { box: 'bg-blue-bg text-blue-fg', icon: 'info', text: 'text-text' },
  warn: { box: 'bg-amber-bg text-amber-fg', icon: 'alert', text: '' },
  danger: { box: 'bg-red-bg text-red-fg', icon: 'alert', text: '' },
  success: { box: 'bg-green-bg text-green-fg', icon: 'checkCircle', text: '' },
}

type NoticeProps = {
  tone?: NoticeTone
  title?: string
  children: ReactNode
  /** 오른쪽 작은 버튼 자리 (Button size="sm") */
  action?: ReactNode
}

/**
 * 안내 상자: 화면이나 폼 위쪽에 놓는 한두 줄 안내
 * - info: 일반 안내, warn: 주의, danger: 실패나 막힘, success: 완료
 * - danger는 화면 낭독기가 바로 읽도록 role="alert" 붙임
 */
export function Notice({
  tone = 'info',
  title,
  children,
  action,
}: NoticeProps) {
  const style = TONE_STYLE[tone]

  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={`flex items-start gap-2.5 rounded-ctl px-3.5 py-2.75 ${style.box}`}
    >
      <Icon name={style.icon} size={18} className="mt-px shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {title && <p className="text-body-strong">{title}</p>}
        <p className={`text-caption ${style.text}`}>{children}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
