import { useId, useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useUpdateMe } from '../api/me'

// 백엔드 제한과 같은 길이
const EMAIL_MAX_LENGTH = 40
// 이름@도메인.최상위 (백엔드 @Email은 빈 값과 a@b도 받아서 화면에서 한 번 더 막음)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type EmailChangeModalProps = {
  /** 지금 이메일, 등록 전이면 null */
  email: string | null
  onClose: () => void
}

/**
 * MY-01 이메일 등록과 변경 모달
 * - 지금 값으로 칸을 채워 시작하고, 바뀐 값이 없거나 비어 있으면 저장 버튼 활성 X
 * - 형식 오류는 칸을 벗어나거나 저장을 누른 뒤에 보여 줌 (입력 중에는 재촉하지 않음)
 * - 빈 값으로는 지울 수 없음 (API에서 null은 "바꾸지 않음")
 */
export function EmailChangeModal({ email, onClose }: EmailChangeModalProps) {
  const formId = useId()
  const [value, setValue] = useState(email ?? '')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState<ApiError>()
  const updateMe = useUpdateMe()

  // 예전에 빈 값으로 저장된 경우도 등록으로 봄
  const isNew = !email
  const trimmed = value.trim()
  const changed = trimmed !== (email ?? '')
  const valid = EMAIL_PATTERN.test(trimmed)
  const showFormatError = touched && trimmed !== '' && !valid

  // 저장 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!updateMe.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!changed || trimmed === '' || updateMe.isPending) return
    if (!valid) {
      setTouched(true)
      return
    }

    updateMe.mutate(
      { email: trimmed },
      {
        onSuccess: () => {
          toast.success(
            isNew ? '이메일을 등록했습니다.' : '이메일을 변경했습니다.',
          )
          onClose()
        },
        onError: (err) =>
          setError(
            // 서버 검사에 걸리면 공통 문구 대신 무엇을 고칠지 알려 줌
            err instanceof ApiError && err.code === 'INVALID_INPUT'
              ? new ApiError(
                  err.code,
                  '이메일 형식이 맞지 않습니다. 주소를 다시 확인하세요.',
                )
              : err instanceof ApiError
                ? err
                : new ApiError(
                    'UNKNOWN',
                    '저장하지 못했습니다. 다시 시도하세요.',
                  ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={isNew ? '이메일 등록' : '이메일 변경'}
      description="알림 메일을 받을 연락처입니다. 로그인에는 쓰지 않습니다."
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={updateMe.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!changed || trimmed === ''}
            busy={updateMe.isPending}
          >
            저장
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      {/* 저장 버튼은 footer에 있어서 form 속성으로 이 form과 연결함 */}
      <form id={formId} noValidate onSubmit={handleSubmit}>
        <FormField
          label="이메일"
          required
          message={
            showFormatError
              ? {
                  tone: 'error',
                  text: '이메일 형식이 아닙니다. 예: hong@example.com',
                }
              : undefined
          }
          help={`${EMAIL_MAX_LENGTH}자까지 입력할 수 있습니다.`}
        >
          <Input
            type="email"
            autoComplete="email"
            placeholder="hong@example.com"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setError(undefined)
            }}
            onBlur={() => setTouched(true)}
            maxLength={EMAIL_MAX_LENGTH}
            data-autofocus
          />
        </FormField>
      </form>
    </Modal>
  )
}
