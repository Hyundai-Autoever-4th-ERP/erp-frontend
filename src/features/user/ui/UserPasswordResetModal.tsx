import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useResetUserPassword } from '../api/users'
import type { User } from '../model/types'

type UserPasswordResetModalProps = {
  user: User
  /** 소속 이름 (본사 또는 지점명) */
  tenancyLabel: string
  onClose: () => void
}

/**
 * US-01 비밀번호 초기화 (본인은 목록에서 막음)
 * - 확인 -> 임시 비밀번호 발급 -> 이 모달에서 한 번만 보여 주고 복사 버튼
 * - 닫으면 임시 비밀번호는 다시 볼 수 없음 (필요하면 다시 초기화)
 */
export function UserPasswordResetModal({
  user,
  tenancyLabel,
  onClose,
}: UserPasswordResetModalProps) {
  const [error, setError] = useState<ApiError>()
  // 발급된 임시 비밀번호 (화면 상태로만 두고 저장하지 않음)
  const [temporaryPassword, setTemporaryPassword] = useState<string>()
  const resetPassword = useResetUserPassword()

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!resetPassword.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    resetPassword.mutate(user.id, {
      onSuccess: (result) => setTemporaryPassword(result.temporaryPassword),
      onError: (err) =>
        setError(
          err instanceof ApiError
            ? err
            : new ApiError(
                'UNKNOWN',
                '초기화하지 못했습니다. 다시 시도하세요.',
              ),
        ),
    })
  }

  const copy = async () => {
    if (!temporaryPassword) return
    try {
      await navigator.clipboard.writeText(temporaryPassword)
      toast.success('임시 비밀번호를 복사했습니다.')
    } catch {
      toast.danger('복사하지 못했습니다. 직접 선택해서 복사하세요.')
    }
  }

  // 2) 발급 완료: 임시 비밀번호 한 번만 보여 줌
  if (temporaryPassword) {
    return (
      <Modal
        open
        onClose={onClose}
        title="비밀번호를 초기화했습니다"
        description={`${user.name} (${user.employeeNumber}) 계정은 대기 상태가 되며, 이 임시 비밀번호로 로그인하면 비밀번호를 바꿔야 합니다.`}
        width={480}
        footer={
          <Button variant="primary" onClick={onClose}>
            확인
          </Button>
        }
      >
        <div className="flex items-center gap-2 rounded-ctl border border-line bg-fog px-4 py-3">
          <span className="flex-1 font-mono text-body-strong tracking-wider text-ink select-all">
            {temporaryPassword}
          </span>
          <Button size="sm" icon="copy" onClick={copy}>
            복사
          </Button>
        </div>
        <Notice tone="warn">
          창을 닫으면 임시 비밀번호를 다시 볼 수 없습니다. 사용자에게 전달한 뒤
          닫으세요.
        </Notice>
      </Modal>
    )
  }

  // 1) 확인
  return (
    <Modal
      open
      onClose={close}
      title="비밀번호를 초기화할까요?"
      description="임시 비밀번호를 새로 발급하고, 계정은 대기 상태로 바뀝니다."
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={resetPassword.isPending}>
            취소
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={resetPassword.isPending}
          >
            초기화
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={64}
        items={[
          { label: '이름', value: user.name },
          { label: '사번', value: user.employeeNumber },
          { label: '소속', value: tenancyLabel },
        ]}
      />
    </Modal>
  )
}
