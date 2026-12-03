import { useId, type ReactNode } from 'react'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'
import { FieldContext } from './fieldContext'

export type FieldMessageTone = 'error' | 'warn' | 'success'

const MESSAGE_STYLE: Record<
  FieldMessageTone,
  { text: string; icon: IconName }
> = {
  error: { text: 'text-red-fg', icon: 'alert' },
  warn: { text: 'text-amber-fg', icon: 'alert' },
  success: { text: 'text-green-fg', icon: 'checkCircle' },
}

/** 입력창 아래 색이 있는 한 줄 안내 (오류, 주의, 확인) */
export function FieldMessage({
  tone,
  children,
}: {
  tone: FieldMessageTone
  children: ReactNode
}) {
  const style = MESSAGE_STYLE[tone]
  return (
    <p className={`flex items-center gap-1.5 text-caption ${style.text}`}>
      <Icon name={style.icon} size={14} className="shrink-0" />
      {children}
    </p>
  )
}

type FormFieldProps = {
  label?: string
  /** 라벨 옆 빨간 * 표시, 입력창에도 필수라고 알림 */
  required?: boolean
  /** 회색 도움말 (ex: 본사 HQ001, 지점 BR001 형식) */
  help?: ReactNode
  /** 색이 있는 안내, error면 입력창 테두리가 빨강으로 변경됨 */
  message?: { tone: FieldMessageTone; text: string }
  className?: string
  children: ReactNode
}

/**
 * 입력 칸 묶음: 라벨, 입력 부품, 안내 문구
 * - 안에 넣은 Input, PasswordInput에 id와 오류 상태 자동으로 넘김 (fieldContext)
 * - 라벨 누르면 입력창에 커서 가고, 화면 낭독기는 안내 문구까지 읽음
 */
export function FormField({
  label,
  required = false,
  help,
  message,
  className = '',
  children,
}: FormFieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const hasMessage = message !== undefined || help !== undefined

  return (
    <FieldContext
      value={{
        id,
        describedBy: hasMessage ? messageId : undefined,
        invalid: message?.tone === 'error',
        required,
      }}
    >
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && (
          <label
            htmlFor={id}
            className="flex items-center gap-1 text-label text-text"
          >
            {label}
            {required && (
              <span aria-hidden="true" className="text-red-fg">
                *
              </span>
            )}
          </label>
        )}
        {children}
        {hasMessage && (
          <div id={messageId} className="flex flex-col gap-1">
            {message && (
              <FieldMessage tone={message.tone}>{message.text}</FieldMessage>
            )}
            {help && <p className="text-caption text-sub">{help}</p>}
          </div>
        )}
      </div>
    </FieldContext>
  )
}
