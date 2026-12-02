import type { ButtonHTMLAttributes } from 'react'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'

type ButtonVariant = 'default' | 'primary' | 'danger' | 'dangerFill' | 'link'
type ButtonSize = 'md' | 'sm'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: IconName
  busy?: boolean
}

// 모든 버튼에 1px 테두리를 두고(없는 버튼은 투명), 그만큼 안쪽 여백을 1px씩 줄인다
// Figma 테두리는 크기에 포함 X, 이렇게 해야 종류가 달라도 버튼 높이가 같음
const SIZE_CLASS: Record<ButtonSize, string> = {
  md: 'gap-1.5 rounded-ctl border px-3.75 py-2 text-body-strong',
  sm: 'gap-1.5 rounded-badge border px-2.25 py-1 text-label',
}

const LINK_SIZE_CLASS: Record<ButtonSize, string> = {
  md: 'gap-1.5 px-0.5 py-1 text-body-strong',
  sm: 'gap-1.5 px-0.5 py-1 text-label',
}

// hover 색은 Figma에 없어서 정한 값 -> enabled: 를 붙여 비활성, 처리 중일 때는 바뀌지 않게 한다
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  default: 'border-line bg-card text-ink enabled:hover:bg-fog',
  primary: 'border-transparent bg-blue text-white enabled:hover:bg-blueD',
  danger: 'border-redLine bg-card text-red-fg enabled:hover:bg-red-bg',
  dangerFill:
    'border-transparent bg-red-fg text-white enabled:hover:opacity-90',
  link: 'text-blueD enabled:hover:underline',
}

const DISABLED_CLASS = 'cursor-not-allowed border-transparent bg-fog text-ter'

/**
 * 공통 버튼 (figma 플러그인 lib.js의 btn)
 * - variant: default 흰 바탕, primary 파랑, danger 빨강 테두리, dangerFill 빨강 채움, link 글자만
 * - busy: 처리 중 -> 아이콘 자리에 도는 아이콘 보여주고 누를 수 없게 함 (중복 요청 방지)
 * - type 기본 값은 button, form 안에서 submit으로 동작하게 하려면 type="submit"을 직접 쓴다
 */

export function Button({
  variant = 'default',
  size = 'md',
  icon,
  busy = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const isLink = variant === 'link'
  const iconSize = size === 'sm' ? 13 : 15
  const tone = disabled
    ? isLink
      ? 'cursor-not-allowed text-ter'
      : DISABLED_CLASS
    : VARIANT_CLASS[variant]

  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={[
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue',
        isLink ? LINK_SIZE_CLASS[size] : SIZE_CLASS[size],
        tone,
        busy ? 'cursor-wait' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {busy ? (
        <Icon name="refresh" size={iconSize} className="animate-spin" />
      ) : (
        icon && !isLink && <Icon name={icon} size={iconSize} />
      )}
      {children}
      {isLink && icon && !busy && <Icon name={icon} size={iconSize} />}
    </button>
  )
}
