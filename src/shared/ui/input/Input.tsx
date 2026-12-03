import type { InputHTMLAttributes, ReactNode } from 'react'
import { useField } from '../form-field/fieldContext'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'
import { fieldBoxClass } from './fieldBox'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** 입력창 안 왼쪽 아이콘 (예: search) */
  icon?: IconName
  /** 입력창 안 오른쪽 끝 (단위 글자, 아이콘, 버튼) */
  suffix?: ReactNode
  /** 오류 테두리 - FormField 안에서는 message가 error일 때 자동으로 켜진다 */
  invalid?: boolean
  /** 글자 정렬 - 숫자 칸은 right (오른쪽 정렬과 같은 너비 숫자) */
  align?: 'left' | 'right'
}

/**
 * 한 줄 입력창 (Figma field의 Input)
 * - 테두리는 바깥 상자, 안쪽 input은 투명하게 두기 (아이콘, 글자 한 상자로 보이게)
 * - 버튼처럼 테두리 1px 안쪽 여백 줄이고 41px에 맞춤
 */
export function Input({
  icon,
  suffix,
  invalid,
  align = 'left',
  disabled,
  className = '',
  id,
  ...props
}: InputProps) {
  const field = useField()
  const isInvalid = invalid ?? field?.invalid ?? false

  return (
    <div
      className={`flex items-center gap-2 px-2.75 py-2.25 ${fieldBoxClass({ disabled, invalid: isInvalid })} ${className}`}
    >
      {icon && <Icon name={icon} size={16} className="shrink-0 text-ter" />}
      <input
        id={id ?? field?.id}
        disabled={disabled}
        aria-invalid={isInvalid || undefined}
        aria-required={field?.required || undefined}
        aria-describedby={field?.describedBy}
        className={`min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-ter disabled:text-sub ${align === 'right' ? 'text-right tabular-nums' : ''}`}
        {...props}
      />
      {suffix}
    </div>
  )
}
