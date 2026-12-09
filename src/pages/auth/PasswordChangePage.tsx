import { useChangePassword } from '@/features/auth/api/password'
import {
  meetsPasswordRules,
  PASSWORD_RULES,
} from '@/features/auth/model/passwordRules'
import { ApiError } from '@/shared/api/client'
import { ROLE_HOME, ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Icon } from '@/shared/ui/icon/Icon'
import { PasswordInput } from '@/shared/ui/input/PasswordInput'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

// AU-02 비밀번호 변경
export function PasswordChangePage() {
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)
  const changePassword = useChangePassword()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<ApiError>()

  // 첫 로그인이나 초기화 직후면 바꿔야 서비스를 쓸 수 있어서 취소가 없음
  const required = user?.passwordChangeRequired ?? false

  const rulesMet = meetsPasswordRules(newPassword)
  const matched = confirmPassword !== '' && confirmPassword === newPassword
  const canSubmit = currentPassword !== '' && rulesMet && matched
  // 현재 비밀번호가 틀린 오류는 그 칸 아래 / 나머지는 위쪽 안내로 표기
  const wrongCurrent = error?.code === 'INVALID_PASSWORD'

  // 입력 고치면 지난 변경 오류 지움
  const clearError = () => setError(undefined)

  // 이전 화면 있으면 돌아가고 주소로 바로 접속 시 첫 화면으로
  const cancel = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else if (user) navigate(ROLE_HOME[user.role], { replace: true })
  }

  const signOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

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
          signOut()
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
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-soft px-4">
      <div className="flex w-120 max-w-full flex-col gap-4.5 rounded-modal border border-line bg-card p-9 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-ctl bg-ink font-kpi text-[16px] text-white">
            P
          </span>
          <span className="font-kpi text-[20px] text-ink">PARTS ERP</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title-focus text-ink">
            {required ? '임시 비밀번호를 변경해 주세요' : '비밀번호 변경'}
          </h1>
          <p className="text-body text-sub">
            {required
              ? '처음 로그인하셨습니다. 새 비밀번호로 변경해야 서비스를 이용하실 수 있습니다.'
              : '현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다.'}
          </p>
        </div>

        {error && !wrongCurrent && (
          <Notice tone="danger">{error.message}</Notice>
        )}
        {/* noValidate: 브라우저 기본 말풍선 대신 우리 안내 문구 사용 */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4.5"
        >
          <FormField
            label={required ? '현재 비밀번호 (임시)' : '현재 비밀번호'}
            required
            message={
              wrongCurrent ? { tone: 'error', text: error.message } : undefined
            }
          >
            <PasswordInput
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value)
                clearError()
              }}
              autoComplete="current-password"
              autoFocus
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
          <div className="flex gap-2">
            {!required && (
              <Button
                onClick={cancel}
                disabled={changePassword.isPending}
                className="flex-1"
              >
                취소
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              disabled={!canSubmit}
              busy={changePassword.isPending}
              className="flex-1"
            >
              비밀번호 변경
            </Button>
          </div>
        </form>
        <p className="text-center text-caption text-sub">
          변경하면 로그아웃되며, 새 비밀번호로 다시 로그인합니다.
        </p>
      </div>
      {user && (
        <p className="flex items-center gap-2 text-caption text-sub">
          {user.name} ({user.employeeNo}), {ROLE_LABEL[user.role]}
          {user.tenancyType === 'BRANCH' ? `, ${user.tenancyCode}` : ''}
          <Button variant="link" size="sm" onClick={signOut}>
            로그아웃
          </Button>
        </p>
      )}
    </div>
  )
}
