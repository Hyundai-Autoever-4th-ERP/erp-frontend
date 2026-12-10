import { PasswordChangeForm } from '@/features/auth/ui/PasswordChangeForm'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { useNavigate } from 'react-router'

// AU-02v 비밀번호 변경 (마이페이지에서 들어옴)
export function MyPasswordPage() {
  const navigate = useNavigate()

  return (
    <>
      <Breadcrumb
        items={[{ label: '마이페이지', to: '/my' }, { label: '비밀번호 변경' }]}
      />
      <PageHeader
        title="비밀번호 변경"
        description="현재 비밀번호를 확인한 뒤 새 비밀번호로 바꿉니다."
      />
      <Card title="비밀번호 변경" className="w-130 max-w-full">
        <PasswordChangeForm
          currentLabel="현재 비밀번호"
          actions={({ canSubmit, pending }) => (
            <div className="flex items-center justify-between gap-3">
              <p className="text-caption text-sub">
                변경하면 로그아웃되며, 새 비밀번호로 다시 로그인합니다.
              </p>
              <div className="flex shrink-0 gap-2">
                <Button onClick={() => navigate('/my')} disabled={pending}>
                  취소
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!canSubmit}
                  busy={pending}
                >
                  비밀번호 변경
                </Button>
              </div>
            </div>
          )}
        />
      </Card>
    </>
  )
}
