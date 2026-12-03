import type { TextareaHTMLAttributes } from 'react'
import { useField } from '../form-field/fieldContext'
import { fieldBoxClass } from '../input/fieldBox'

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean
}

/**
 * 여러 줄 입력창 - 메모, 조정 사유, 거절 사유
 * - maxLength와 value를 함께 넘기면 오른쪽 아래에 글자 수 보여줌
 * - 크기 조절 손잡이는 off, 높이는 rows로 정함
 */
export function Textarea({
  invalid,
  disabled,
  maxLength,
  rows = 3,
  className = '',
  id,
  ...props
}: TextareaProps) {
  const field = useField()
  const isInvalid = invalid ?? field?.invalid ?? false
  const showCount = maxLength !== undefined && props.value !== undefined

  return (
    <div
      className={`flex flex-col gap-1 px-2.75 py-2.25 ${fieldBoxClass({ disabled, invalid: isInvalid })} ${className}`}
    >
      <textarea
        {...props}
        id={id ?? field?.id}
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        aria-invalid={isInvalid || undefined}
        aria-required={field?.required || undefined}
        aria-describedby={field?.describedBy}
        className="w-full resize-none bg-transparent text-body text-text outline-none placeholder:text-ter disabled:text-sub"
      />
      {showCount && (
        <span className="self-end text-caption text-ter tabular-nums">
          {String(props.value).length} / {maxLength}
        </span>
      )}
    </div>
  )
}
