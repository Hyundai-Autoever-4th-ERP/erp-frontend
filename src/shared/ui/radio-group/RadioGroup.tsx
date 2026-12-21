import { useId, type ReactNode } from 'react'

export type RadioOption<V extends string> = {
  value: V
  label: string
  /** 선택지 아래 회색 설명 (ex: 승인, 조정, 창고 관리) */
  description?: string
  disabled?: boolean
}

type RadioGroupProps<V extends string> = {
  label?: string
  required?: boolean
  help?: ReactNode
  options: RadioOption<V>[]
  /** 아직 고르지 않았으면 '' */
  value: V | ''
  onChange: (value: V) => void
}

/**
 * 카드형 라디오: 선택지가 2~3개이고 설명 필요한 곳 (역할 선택 등)
 * - 진짜 radio는 화면에서 숨기고 겉모양만 그림, 방향키 이동과 화면 낭독기 -> radio
 * - 라벨과 묶음은 FormField 대신 role="radiogroup"
 */
export function RadioGroup<V extends string>({
  label,
  required = false,
  help,
  options,
  value,
  onChange,
}: RadioGroupProps<V>) {
  const id = useId()
  const labelId = `${id}-label`
  const helpId = `${id}-help`

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <span
          id={labelId}
          className="flex items-center gap-1 text-label text-text"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="text-red-fg">
              *
            </span>
          )}
        </span>
      )}
      <div
        role="radiogroup"
        aria-labelledby={label ? labelId : undefined}
        aria-required={required || undefined}
        aria-describedby={help ? helpId : undefined}
        className="flex gap-2"
      >
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={`relative flex flex-1 items-center gap-2.5 rounded-ctl border px-3 py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue ${checked ? 'border-blue bg-tint' : 'border-line bg-card'} ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
            >
              <input
                type="radio"
                name={id}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`size-4.5 shrink-0 rounded-pill bg-card ${checked ? 'border-5 border-blue' : 'border-[1.5px] border-ctlLine'}`}
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-body-strong text-ink">
                  {option.label}
                </span>
                {option.description && (
                  <span className="text-caption break-keep text-sub">
                    {option.description}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>
      {help && (
        <p id={helpId} className="text-caption text-sub">
          {help}
        </p>
      )}
    </div>
  )
}
