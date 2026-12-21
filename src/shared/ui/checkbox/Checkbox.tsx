import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon'

type CheckboxProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  /** 체크박스 오른쪽 글자 (예: 등록 후 계속 등록) */
  children: ReactNode
}

/**
 * 체크박스: 확인 문구에 동의하거나 옵션 켜고 끄기
 * - 진짜 checkbox는 숨기고 네모만 그림, 글자 눌러도 체크됨
 * - peer: 숨긴 checkbox에 키보드 초점이 오면 옆 네모에 초점 테두리 그림
 */
export function Checkbox({
  checked,
  onChange,
  disabled = false,
  children,
}: CheckboxProps) {
  return (
    <label
      // relative: 숨긴 input을 이 줄 안에 둠 (없으면 스크롤 목록 밖에 놓여, 누를 때 페이지가 그쪽으로 내려감)
      className={`relative inline-flex w-fit items-center gap-2 text-body text-text ${disabled ? `cursor-not-allowed opacity-50` : `cursor-pointer`}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex size-4.5 shrink-0 items-center justify-center rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue ${checked ? 'bg-blue text-white' : 'border-[1.5px] border-ctlLine bg-card'}`}
      >
        {checked && <Icon name="check" size={12} strokeWidth={3} />}
      </span>
      {children}
    </label>
  )
}
