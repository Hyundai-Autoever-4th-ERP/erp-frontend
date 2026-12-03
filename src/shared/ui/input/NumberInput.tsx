import { useState } from 'react'
import { formatNumber } from '@/shared/lib/format'
import { Input, type InputProps } from './Input'

type NumberInputProps = Omit<
  InputProps,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'inputMode' | 'align'
> & {
  /** 비어 있으면 undefined */
  value: number | undefined
  onChange: (value: number | undefined) => void
}

// Number로 바꿔도 정확한 자릿수 (9천조 아래)
const MAX_DIGITS = 15

/**
 * 숫자 입력창 (Figma field의 right): 수량, 금액처럼 0 이상의 정수
 * - 입력 중에는 숫자만, 칸을 벗어나면 쉼표를 붙여 보여준다
 * - 숫자가 아닌 글자는 지우고, 화면에는 number로 알림 (서버에 그대로 보낼 값)
 */
export function NumberInput({
  value,
  onChange,
  onFocus,
  onBlur,
  ...props
}: NumberInputProps) {
  const [focused, setFocused] = useState(false)

  const display =
    value === undefined ? '' : focused ? String(value) : formatNumber(value)

  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      align="right"
      value={display}
      onChange={(event) => {
        const digits = event.target.value
          .replace(/[^0-9]/g, '')
          .slice(0, MAX_DIGITS)
        onChange(digits === '' ? undefined : Number(digits))
      }}
      onFocus={(event) => {
        setFocused(true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        setFocused(false)
        onBlur?.(event)
      }}
    />
  )
}
