import { Navigate, useNavigate } from 'react-router'
import { PasswordChangeForm } from '@/features/auth/ui/PasswordChangeForm'
import { ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Button } from '@/shared/ui/button/Button'

// AU-02 첫 로그인 비밀번호 변경 (바꿔야 서비스를 쓸 수 있어서 취소가 없음)
export function PasswordChangePage() {
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)

  // 바꿀 필요가 없는 계정은 마이페이지의 비밀번호 변경 화면으로 보냄
  if (user && !user.passwordChangeRequired) {
    return <Navigate to="/my/password" replace />
  }

  const signOut = () => {
    logout()
    navigate('/login', { replace: true })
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
            임시 비밀번호를 변경해 주세요
          </h1>
          <p className="text-body text-sub">
            처음 로그인하셨습니다. 새 비밀번호로 변경해야 서비스를 이용하실 수
            있습니다.
          </p>
        </div>

        <PasswordChangeForm
          currentLabel="현재 비밀번호 (임시)"
          actions={({ canSubmit, pending }) => (
            <Button
              type="submit"
              variant="primary"
              disabled={!canSubmit}
              busy={pending}
            >
              비밀번호 변경
            </Button>
          )}
        />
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
