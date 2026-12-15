import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useUpdateUserStatus } from '../api/users'
import type { User } from '../model/types'

type UserStatusModalProps = {
  user: User
  /** 소속 이름 (본사 또는 지점명) */
  tenancyLabel: string
  onClose: () => void
}

/**
 * US-01 계정 정지, 정지 해제 확인 모달 (본인은 목록에서 막음)
 * - 정지가 아닌 계정 -> 정지, 정지된 계정 -> 활성으로 해제
 */
export function UserStatusModal({
  user,
  tenancyLabel,
  onClose,
}: UserStatusModalProps) {
  const [error, setError] = useState<ApiError>()
  const updateUserStatus = useUpdateUserStatus()

  const suspending = user.userStatus !== 'SUSPENDED'
  const action = suspending ? '정지' : '정지 해제'

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!updateUserStatus.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    updateUserStatus.mutate(
      { id: user.id, userStatus: suspending ? 'SUSPENDED' : 'ACTIVE' },
      {
        onSuccess: () => {
          toast.success(
            `${user.name} (${user.employeeNumber}) 계정을 ${action}했습니다.`,
          )
          onClose()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  `${action}하지 못했습니다. 다시 시도하세요.`,
                ),
          ),
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={suspending ? '계정을 정지할까요?' : '계정 정지를 해제할까요?'}
      description={
        suspending
          ? '정지하면 이 사용자는 로그인할 수 없습니다.'
          : '정지를 해제하면 다시 로그인할 수 있습니다.'
      }
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={updateUserStatus.isPending}>
            취소
          </Button>
          <Button
            variant={suspending ? 'dangerFill' : 'primary'}
            onClick={submit}
            busy={updateUserStatus.isPending}
          >
            {action}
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
