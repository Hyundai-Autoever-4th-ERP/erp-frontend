import type { SVGProps } from 'react'

type BrandSymbolProps = Omit<SVGProps<SVGSVGElement>, 'children'>

/**
 * 현대파츠 심볼 (사이드바, 로그인 화면 로고)
 * - 색은 글자색(currentColor)을 따름, 크기는 className으로 정함 (예: size-8 text-brand)
 * - 옆에 HYUNDAI PARTS 글자가 함께 있어 그림은 읽지 않게 숨김
 */
export function BrandSymbol(props: BrandSymbolProps) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M255.69 16.00L36.03 143.04L36.03 381.48L206.87 480.35L206.87 372.71L131.15 328.91L131.15 194.36L255.69 122.39L377.10 192.48L467.84 138.66ZM255.69 161.19L168.70 211.25L255.69 261.32L342.68 211.25ZM255.69 284.47L475.97 157.43L475.97 263.82L348.93 337.04L348.93 442.18L255.69 496.00Z" />
    </svg>
  )
}
