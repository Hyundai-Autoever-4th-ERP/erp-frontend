import { useState } from 'react'
import { Button } from '@/shared/ui/button/Button'
import { DropdownMenu } from '@/shared/ui/dropdown-menu/DropdownMenu'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'

// 미리보기용 모달, 알림 메시지, 드롭다운 메뉴. US-01 비밀번호 초기화 흐름 모양
export function OverlayPreview() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [action, setAction] = useState('(없음)')

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setConfirmOpen(true)}>모달 열기</Button>
        <Button onClick={() => toast.success('SO-2026-0137을 승인했습니다.')}>
          성공 알림
        </Button>
        <Button
          onClick={() => toast.danger('저장하지 못했습니다. 다시 시도하세요.')}
        >
          실패 알림
        </Button>
        <Button onClick={() => toast.info('새 발주요청이 1건 있습니다.')}>
          안내 알림
        </Button>
        <DropdownMenu
          items={[
            {
              key: 'reset',
              label: '비밀번호 초기화',
              icon: 'key',
              onSelect: () => setConfirmOpen(true),
            },
            {
              key: 'edit',
              label: '정보 수정',
              icon: 'user',
              description: '본인 계정은 마이페이지에서 수정',
              disabled: true,
              onSelect: () => setAction('정보 수정'),
            },
            'divider',
            {
              key: 'suspend',
              label: '계정 정지',
              icon: 'ban',
              tone: 'danger',
              onSelect: () => setAction('계정 정지'),
            },
          ]}
          trigger={(props) => (
            <Button {...props} icon="more">
              관리
            </Button>
          )}
        />
      </div>
      <p className="text-caption text-sub">드롭다운에서 고른 항목: {action}</p>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        width={500}
        title="박철수 (HQ002)의 비밀번호를 초기화할까요?"
        description="본사 담당자, 본사"
        footer={
          <>
            <Button onClick={() => setConfirmOpen(false)}>취소</Button>
            <Button
              variant="primary"
              onClick={() => {
                setConfirmOpen(false)
                toast.success('비밀번호를 초기화했습니다.')
              }}
            >
              초기화
            </Button>
          </>
        }
      >
        <Notice tone="warn">
          초기화하면 기존 비밀번호는 바로 쓸 수 없고, 다음 로그인 때 새
          비밀번호를 설정해야 합니다.
        </Notice>
      </Modal>
    </>
  )
}
