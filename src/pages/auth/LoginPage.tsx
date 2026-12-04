// AU-01 로그인
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { DEV_LOGIN_HINT, devLogin } from '@/features/auth/model/devUsers'
import { ROLE_HOME } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { PasswordInput } from '@/shared/ui/input/PasswordInput'
import { Notice } from '@/shared/ui/notice/Notice'

type LoginError = 'INVALID' | 'SUSPENDED'

const HELP_DESK = 'IT 지원팀 내선 1234'

export function LoginPage() {
  const user = useSessionStore((state) => state.user)
  const login = useSessionStore((state) => state.login)
  const expired = useSessionStore((state) => state.expired)

  const [employeeNo, setEmployeeNo] = useState('')
  const [password, setPassword] = useState('')
  // 로그인 버튼을 한 번 누른 뒤부터 빈 칸 오류를 보여 준다 (처음부터 빨간 칸이면 불편하다)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<LoginError>()
  const [showHelp, setShowHelp] = useState(false)

  // 로그인되면 (또는 이미 로그인한 채 /login에 오면) 역할별 첫 화면으로 보낸다
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />

  const employeeNoEmpty = employeeNo.trim() === ''
  const passwordEmpty = password === ''

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // 폼 제출 기본 동작 (페이지 새로고침)을 막음
    event.preventDefault()
    setSubmitted(true)
    setError(undefined)
    if (employeeNoEmpty || passwordEmpty) return

    const result = devLogin(employeeNo, password)
    if (!result.ok) {
      setError(result.reason)
      return
    }
    login(result.user)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-soft px-4">
      <div className="flex w-110 max-w-full flex-col gap-4.5 rounded-modal border border-line bg-card p-9 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-ctl bg-ink font-kpi text-[16px] text-white">
            P
          </span>
          <span className="font-kpi text-[20px] text-ink">PARTS ERP</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title-focus text-ink">로그인</h1>
          <p className="text-body text-sub">사번과 비밀번호를 입력하세요.</p>
        </div>

        {expired && !error && (
          <Notice tone="warn">
            로그인 시간이 만료되었습니다. 다시 로그인하세요.
          </Notice>
        )}

        {error === 'INVALID' && (
          <Notice tone="danger">사번 또는 비밀번호가 올바르지 않습니다.</Notice>
        )}
        {error === 'SUSPENDED' && (
          <Notice tone="danger" title="정지된 계정입니다.">
            로그인할 수 없습니다. 계정 정지 해제는 시스템 관리자에게 요청하세요.{' '}
            {HELP_DESK}
          </Notice>
        )}

        {/* noValidate: 브라우저 기본 말풍선 대신 우리 오류 문구를 쓴다 */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4.5"
        >
          <FormField
            label="사번"
            required
            help="본사 HQ001, 지점 BR001 형식"
            message={
              submitted && employeeNoEmpty
                ? { tone: 'error', text: '사번을 입력하세요.' }
                : undefined
            }
          >
            <Input
              value={employeeNo}
              onChange={(event) => setEmployeeNo(event.target.value)}
              placeholder="사번"
              autoComplete="username"
              autoFocus
            />
          </FormField>
          <FormField
            label="비밀번호"
            required
            message={
              submitted && passwordEmpty
                ? { tone: 'error', text: '비밀번호를 입력하세요.' }
                : undefined
            }
          >
            <PasswordInput
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="비밀번호"
              autoComplete="current-password"
            />
          </FormField>
          <Button type="submit" variant="primary" className="w-full">
            로그인
          </Button>
        </form>
        {error === 'INVALID' || showHelp ? (
          <Notice>
            비밀번호를 잊었다면 시스템 관리자에게 초기화를 요청하세요.{' '}
            {HELP_DESK}
          </Notice>
        ) : (
          <Button
            variant="link"
            onClick={() => setShowHelp(true)}
            className="self-center"
          >
            비밀번호를 잊으셨나요?
          </Button>
        )}
      </div>
      <p className="text-caption text-sub">현대 파츠 통합 부품 ERP</p>
      {import.meta.env.DEV && (
        <p className="text-caption text-ter">{DEV_LOGIN_HINT}</p>
      )}
    </div>
  )
}
