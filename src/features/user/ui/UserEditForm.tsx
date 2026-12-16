import { useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { ROLE_LABEL, ROLES, type Role } from '@/shared/session/roles'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { Select } from '@/shared/ui/select/Select'
import { toast } from '@/shared/ui/toast/toastStore'
import { useUpdateUser } from '../api/users'
import { tenancyMismatch } from '../model/tenancy'
import type { TenancyOption, UpdateUserInput, User } from '../model/types'

const MAX_NAME = 30
const MAX_POSITION = 20

const ROLE_OPTIONS = ROLES.map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}))

type FormValues = {
  name: string
  position: string
  tenancy: string
  role: Role
}

/** 처음 값과 비교해 바뀐 항목만 (PATCH는 보낸 항목만 바뀜) */
function toChanges(
  user: User,
  values: FormValues,
  tenancy: TenancyOption | undefined,
): UpdateUserInput {
  const changes: UpdateUserInput = {}
  if (values.name.trim() !== user.name) changes.name = values.name.trim()
  // 직급이 없던 사용자(null)는 빈 칸 그대로면 바뀐 것이 아님
  if (values.position.trim() !== (user.position ?? '')) {
    changes.position = values.position.trim()
  }
  // 소속은 유형과 코드를 함께 보냄
  if (tenancy && tenancy.value !== user.tenancyCode) {
    changes.tenancyType = tenancy.type
    changes.tenancyCode = tenancy.value
  }
  if (values.role !== user.role) changes.role = values.role
  return changes
}

type UserEditFormProps = {
  user: User
  /** 본사 + 활성 지점 (화면이 창고 목록으로 만들어 넘김) */
  tenancyOptions: TenancyOption[]
  /** 지금 소속 이름 (비활성 지점이라 선택지에 없을 때 씀) */
  tenancyLabel: string
  /** 로그인한 본인이면 역할을 못 바꿈 */
  isMe: boolean
  /** 저장했거나 취소해서 보기 모드로 돌아갈 때 */
  onDone: () => void
}

/**
 * US-03 사용자 상세의 수정 모드 (기본 정보 카드 자리)
 * - 이름, 직급, 소속, 역할만 수정, 사번은 못 바꿈
 * - 본인의 역할은 바꿀 수 없음 (관리자 권한을 스스로 잃지 않게)
 * - 역할과 소속이 맞지 않거나 바뀐 것이 없으면 저장 버튼이 꺼짐
 */
export function UserEditForm({
  user,
  tenancyOptions,
  tenancyLabel,
  isMe,
  onDone,
}: UserEditFormProps) {
  const [values, setValues] = useState<FormValues>({
    name: user.name,
    position: user.position ?? '',
    tenancy: user.tenancyCode,
    role: user.role,
  })
  const [error, setError] = useState<ApiError>()
  // 고친 내용이 있는데 취소하면 버릴지 한 번 묻는 모달
  const [askDiscard, setAskDiscard] = useState(false)
  const updateUser = useUpdateUser()

  // 지금 소속이 선택지에 없으면(비활성 지점 등) 지금 값으로 남겨 둠
  const options = tenancyOptions.some(
    (option) => option.value === user.tenancyCode,
  )
    ? tenancyOptions
    : [
        {
          value: user.tenancyCode,
          label: tenancyLabel,
          type: user.tenancyType,
        },
        ...tenancyOptions,
      ]

  const change = (patch: Partial<FormValues>) => {
    setValues((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const tenancy = options.find((option) => option.value === values.tenancy)
  const mismatch = tenancy
    ? tenancyMismatch(values.role, tenancy.type)
    : undefined
  const changes = toChanges(user, values, tenancy)
  const dirty = Object.keys(changes).length > 0
  const nameEmpty = values.name.trim() === ''

  const cancel = () => {
    if (updateUser.isPending) return
    if (dirty) setAskDiscard(true)
    else onDone()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (nameEmpty || mismatch || !dirty || updateUser.isPending) return
    updateUser.mutate(
      { id: user.id, input: changes },
      {
        onSuccess: () => {
          toast.success(
            `${values.name.trim()} (${user.employeeNumber}) 사용자 정보를 저장했습니다.`,
          )
          onDone()
        },
        onError: (err) =>
          setError(
            err instanceof ApiError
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
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Notice tone="danger">{error.message}</Notice>}
      <FormField label="사번" help="사번은 바꿀 수 없습니다.">
        <Input value={user.employeeNumber} disabled />
      </FormField>
      <FormField
        label="이름"
        required
        message={
          nameEmpty ? { tone: 'error', text: '이름을 입력하세요.' } : undefined
        }
      >
        <Input
          value={values.name}
          onChange={(event) => change({ name: event.target.value })}
          maxLength={MAX_NAME}
          invalid={nameEmpty}
          data-autofocus
          autoFocus
        />
      </FormField>
      <FormField label="직급" help="선택 입력">
        <Input
          value={values.position}
          onChange={(event) => change({ position: event.target.value })}
          placeholder="예) 대리"
          maxLength={MAX_POSITION}
        />
      </FormField>
      <FormField label="소속" required>
        <Select
          options={options}
          value={values.tenancy}
          onChange={(value) => change({ tenancy: value })}
        />
      </FormField>
      <FormField
        label="역할"
        required
        help={isMe ? '본인의 역할은 바꿀 수 없습니다.' : undefined}
        message={mismatch ? { tone: 'error', text: mismatch } : undefined}
      >
        <Select
          options={ROLE_OPTIONS}
          value={values.role}
          onChange={(value) => change({ role: value })}
          disabled={isMe}
        />
      </FormField>
      {changes.role === 'ADMIN' && (
        <Notice tone="warn">
          관리자 권한은 신중히 부여하세요. 모든 사용자와 데이터를 관리할 수
          있습니다.
        </Notice>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={cancel} disabled={updateUser.isPending}>
          취소
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={nameEmpty || mismatch !== undefined || !dirty}
          busy={updateUser.isPending}
        >
          저장
        </Button>
      </div>

      {askDiscard && (
        <Modal
          open
          onClose={() => setAskDiscard(false)}
          title="수정한 내용을 버릴까요?"
          description="저장하지 않은 내용은 사라집니다."
          width={420}
          footer={
            <>
              <Button onClick={() => setAskDiscard(false)}>계속 수정</Button>
              <Button variant="danger" onClick={onDone}>
                버리기
              </Button>
            </>
          }
        />
      )}
    </form>
  )
}
