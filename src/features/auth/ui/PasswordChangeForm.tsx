import { useSessionStore } from '@/shared/session/sessionStore'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useChangePassword } from '../api/password'
import { ApiError } from '@/shared/api/client'
import { meetsPasswordRules, PASSWORD_RULES } from '../model/passwordRules'
import { toast } from '@/shared/ui/toast/toastStore'
import { FormField } from '@/shared/ui/form-field/FormField'
import { PasswordInput } from '@/shared/ui/input/PasswordInput'
import { Notice } from '@/shared/ui/notice/Notice'
import { Icon } from '@/shared/ui/icon/Icon'

type PasswordChangeFormProps = {
  /** 현재 비밀번호 칸 이름 (첫 로그인이면 임시 비밀번호라고 알려 줌) */
  currentLabel: string
  /** 현재 비밀번호 칸 아래 회색 도움말 */
  currentHelp?: string
  /** 현재 비밀번호의 앞뒤 공백을 지울지 (임시 비밀번호는 공백이 없어서 붙여 넣을 때 딸려온 공백만 지움) */
  trimCurrent?: boolean
  /** 폼 맨 아래 버튼 자리, 버튼 on/off 가능하게 지금 상태 넘겨 줌 */
  actions: (state: { canSubmit: boolean; pending: boolean }) => ReactNode
}

/**
 * 비밀번호 변경 폼 (AU-02, AU-02v 공통)
 * - 현재 비밀번호, 새 비밀번호 (규칙 체크리스트), 새 비밀번호 확인
 * - 바꾸면 로그아웃하고 로그인 화면으로 보냄
 * - 버튼 모양과 위치는 쓰는 화면이 actions로 정함
 */
export function PasswordChangeForm({
  currentLabel,
  currentHelp,
  trimCurrent = false,
  actions,
}: PasswordChangeFormProps) {
  const navigate = useNavigate()
  const logout = useSessionStore((state) => state.logout)
  const changePassword = useChangePassword()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<ApiError>()

  const rulesMet = meetsPasswordRules(newPassword)
  const matched = confirmPassword !== '' && confirmPassword === newPassword
  const canSubmit = currentPassword !== '' && rulesMet && matched
  // 현재 비밀번호가 틀린 오류는 그 칸 아래, 나머지는 위쪽 안내로 표시
  const wrongCurrent = error?.code === 'INVALID_PASSWORD'

  // 입력을 고치면 지난 변경 오류 지움
  const clearError = () => setError(undefined)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit || changePassword.isPending) return

    changePassword.mutate(
      {
        currentPassword,
        newPassword,
        confirmNewPassword: confirmPassword,
      },
      {
        onSuccess: () => {
          toast.success('비밀번호를 변경했습니다. 새 비밀번호로 로그인하세요.')
          logout()
          navigate('/login', { replace: true })
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '비밀번호를 변경하지 못했습니다. 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  return (
    // noValidate: 브라우저 기본 말풍선 대신 우리 안내 문구 사용
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4.5">
      {error && !wrongCurrent && <Notice tone="danger">{error.message}</Notice>}
      <FormField
        label={currentLabel}
        required
        help={currentHelp}
        message={
          wrongCurrent ? { tone: 'error', text: error.message } : undefined
        }
      >
        <PasswordInput
          value={currentPassword}
          onChange={(event) => {
            const value = event.target.value
            setCurrentPassword(trimCurrent ? value.trim() : value)
            clearError()
          }}
          autoComplete="current-password"
          // 페이지에서는 autoFocus, 모달에서는 data-autofocus로 처음 커서를 둠
          autoFocus
          data-autofocus
        />
      </FormField>
      <div className="flex flex-col gap-2">
        <FormField label="새 비밀번호" required>
          <PasswordInput
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value)
              clearError()
            }}
            maxLength={20}
            autoComplete="new-password"
          />
        </FormField>
        {/* 입력할 때마다 규칙을 하나씩 확인해서 초록 체크로 바꿈 */}
        <ul className="flex flex-col gap-1.5">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(newPassword)
            return (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 text-caption ${met ? 'text-green-fg' : 'text-sub'}`}
              >
                <Icon
                  name={met ? 'checkCircle' : 'info'}
                  size={14}
                  className={`shrink-0 ${met ? '' : 'text-ter'}`}
                />
                {rule.label}
              </li>
            )
          })}
        </ul>
      </div>
      <FormField
        label="새 비밀번호 확인"
        required
        message={
          confirmPassword === ''
            ? undefined
            : matched
              ? { tone: 'success', text: '비밀번호가 일치합니다.' }
              : { tone: 'error', text: '새 비밀번호와 일치하지 않습니다.' }
        }
      >
        <PasswordInput
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value)
            clearError()
          }}
          maxLength={20}
          autoComplete="new-password"
        />
      </FormField>
      {actions({ canSubmit, pending: changePassword.isPending })}
    </form>
  )
}
