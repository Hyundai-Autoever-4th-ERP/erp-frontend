import type { SVGProps } from 'react'
import { FILLED_ICONS, ICONS, type IconName } from './icons'

type IconProps = Omit<
  SVGProps<SVGSVGElement>,
  'children' | 'dangerouslySetInnerHTML'
> & {
  name: IconName
  size?: number
}
export function Icon({
  name,
  size = 18,
  strokeWidth = 1.8,
  ...props
}: IconProps) {
  const filled = FILLED_ICONS.has(name)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}

      // 아이콘 SVG는 코드에 고정된 값만 넣으므로 안전하다. 사용자 입력은 절대 넣지 말 것 (XSS)
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  )
}
