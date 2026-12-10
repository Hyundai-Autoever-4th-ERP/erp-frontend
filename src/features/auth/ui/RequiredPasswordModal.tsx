import { useSessionStore } from '@/shared/session/sessionStore'
import { Modal } from '@/shared/ui/modal/Modal'
import { useNavigate } from 'react-router'
import { PasswordChangeForm } from './PasswordChangeForm'
import { ROLE_LABEL } from '@/shared/session/roles'
import { Button } from '@/shared/ui/button/Button'

/**
 * AU-02 필수 비밀번호 변경 모달 (첫 로그인, 비밀번호 초기화 직후)
 * - 첫 화면 위에 띄우고, 바꾸기 전에는 닫을 수 없음 (onClose를 넘기지 않음)
 * - 로그인할 때 쓴 임시 비밀번호를 한 번 더 붙여 넣게 안내하고, 딸려온 공백 지움
 */
export function RequiredPasswordModal() {
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)

  const signOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <Modal
      open
      title="임시 비밀번호를 변경해 주세요"
      description="임시 비밀번호로 로그인하셨습니다. 새 비밀번호로 변경해야 서비스를 이용하실 수 있습니다."
      width={480}
    >
      <PasswordChangeForm
        currentLabel="임시 비밀번호"
        currentHelp="로그인할 때 입력한 임시 비밀번호를 그대로 붙여 넣으세요."
        trimCurrent
        actions={({ canSubmit, pending }) => (
          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={!canSubmit}
              busy={pending}
            >
              비밀번호 변경
            </Button>
            <p className="text-center text-caption text-sub">
              변경하면 로그아웃되며, 새 비밀번호로 다시 로그인합니다.
            </p>
          </div>
        )}
      />
      {user && (
        <p className="flex items-center justify-center gap-2 border-t border-line pt-4 text-caption text-sub">
          {user.name} ({user.employeeNo}), {ROLE_LABEL[user.role]}
          {user.tenancyType === 'BRANCH' ? `, ${user.tenancyCode}` : ''}
          <Button variant="link" size="sm" onClick={signOut}>
            로그아웃
          </Button>
        </p>
      )}
    </Modal>
  )
}
