import type { SelectHTMLAttributes } from 'react'
import { useField } from '../form-field/fieldContext'
import { Icon } from '../icon/Icon'
import { fieldBoxClass } from '../input/fieldBox'

export type SelectOption<V extends string> = {
  value: V
  label: string
  disabled?: boolean
}

type SelectProps<V extends string> = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'value' | 'defaultValue' | 'onChange' | 'children'
> & {
  options: SelectOption<V>[]
  /** 아직 고르지 않았으면 '' */
  value: V | ''
  onChange: (value: V) => void
  /** 고르기 전 보이는 회색 글자 (예: 선택) */
  placeholder?: string
  invalid?: boolean
}

/**
 * 선택 상자 : 브라우저 기본 select에 입력창과 같은 테두리 입힘
 * - 펼친 목록은 브라우저가 그려서 키보드, 화면 낭독기, 휴대폰에서 그대로 동작
 * - <V> : 고를 수 있는 값의 종류 화면에서 정함
 */
export function Select<V extends string>({
  options,
  value,
  onChange,
  placeholder,
  invalid,
  disabled,
  className = '',
  id,
  ...props
}: SelectProps<V>) {
  const field = useField()
  const isInvalid = invalid ?? field?.invalid ?? false

  return (
    <div className={`relative ${className}`}>
      <select
        {...props}
        id={id ?? field?.id}
        value={value}
        disabled={disabled}
        // option에 넣은 값만 고를 수 있어서 V로 바꿔도 안전하다
        onChange={(event) => onChange(event.target.value as V)}
        aria-invalid={isInvalid || undefined}
        aria-required={field?.required || undefined}
        aria-describedby={field?.describedBy}
        className={`w-full appearance-none py-2.25 pr-9 pl-2.75 text-body outline-none disabled:cursor-not-allowed ${fieldBoxClass({ disabled, invalid: isInvalid })} ${value === '' ? 'text-ter' : disabled ? 'text-sub' : 'text-text'}`}
      >
        {placeholder !== undefined && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
      <Icon
        name="chevDown"
        size={16}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sub"
      />
    </div>
  )
}
