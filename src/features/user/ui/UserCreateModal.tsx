import { ApiError } from '@/shared/api/client'
import {
  isBranchRole,
  ROLE_LABEL,
  ROLES,
  type Role,
} from '@/shared/session/roles'
import type { TenancyType } from '@/shared/session/sessionStore'
import { useId, useState, type FormEvent } from 'react'
import { useCreateUser } from '../api/users'
import { Modal } from '@/shared/ui/modal/Modal'
import { Button } from '@/shared/ui/button/Button'
import { TemporaryPassword } from './TemporaryPassword'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Select } from '@/shared/ui/select/Select'
import { Input } from '@/shared/ui/input/Input'
import { Notice } from '@/shared/ui/notice/Notice'
import type { UserCredentialResult } from '../model/types'

const EMPLOYEE_NUMBER_PATTERN = /^[A-Z0-9]+$/
const MAX_NAME = 30

const ROLE_OPTIONS = ROLES.map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}))

/** 소속 선택지 (본사, 활성 지점), 지점은 창고 목록에서 화면이 만들어 넘김 */
export type TenancyOption = {
  /** 본사는 HQ, 지점은 지점 코드 (=창고 코드) */
  value: string
  label: string
  type: TenancyType
}

type FormValues = {
  employeeNumber: string
  name: string
  tenancy: string
  role: Role | ''
  position: string
}

const EMPTY_FORM: FormValues = {
  employeeNumber: '',
  name: '',
  tenancy: '',
  role: '',
  position: '',
}

type UserCreateModalProps = {
  tenancyOptions: TenancyOption[]
  onClose: () => void
}

/**
 * US-02 사용자 추가 모달 (ADMIN 전용)
 * - 등록하면 대기(PENDING) 계정이 생기고, 첫 로그인 때 비밀번호 변경이 강제됨
 * - 임시 비밀번호는 등록 뒤 이 모달에서 한 번만 보여 줌
 * - 역할과 소속이 맞지 않으면(지점 역할인데 본사 소속 등) 등록을 막음
 */
export function UserCreateModal({
  tenancyOptions,
  onClose,
}: UserCreateModalProps) {
  const formId = useId()
  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  const [error, setError] = useState<ApiError>()
  // 입력이 있는데 닫으려 하면 버릴지 한 번 묻는 모달
  const [askDiscard, setAskDiscard] = useState(false)
  // 등록 결과 (임시 비밀번호 표시)
  const [created, setCreated] = useState<UserCredentialResult>()
  const createUser = useCreateUser()

  const change = (patch: Partial<FormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const tenancy = tenancyOptions.find((option) => option.value === form.tenancy)
  const employeeNumberInvalid =
    form.employeeNumber !== '' &&
    !EMPLOYEE_NUMBER_PATTERN.test(form.employeeNumber)
  const duplicate = error?.code === 'DUPLICATE_EMPLOYEE_NUMBER'
  // 지점 역할은 지점 소속, 본사 역할 (ADMIN 포함)은 본사 소속
  const mismatch =
    tenancy !== undefined &&
    form.role !== '' &&
    isBranchRole(form.role) !== (tenancy.type === 'BRANCH')
  const filled =
    form.employeeNumber !== '' &&
    form.name.trim() !== '' &&
    tenancy !== undefined &&
    form.role !== ''
  const dirty = Object.entries(form).some(([, value]) => value !== '')

  // 처리 중에는 닫지 않고, 입력이 있으면 버릴지 확인한다
  const close = () => {
    if (createUser.isPending) return
    if (dirty) setAskDiscard(true)
    else onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!filled || employeeNumberInvalid || mismatch || createUser.isPending)
      return
    if (!tenancy || form.role === '') return
    createUser.mutate(
      {
        employeeNumber: form.employeeNumber,
        name: form.name.trim(),
        role: form.role,
        tenancyType: tenancy.type,
        tenancyCode: tenancy.value,
        position: form.position.trim() || undefined,
      },
      {
        onSuccess: setCreated,
        onError: (err) =>
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '등록하지 못했습니다. 다시 시도하세요.',
                ),
          ),
      },
    )
  }

  // 2) 등록 완료: 임시 비밀번호 한 번만 보여 줌
  if (created) {
    return (
      <Modal
        open
        onClose={onClose}
        title="사용자를 등록했습니다"
        description={`${created.name} (${created.employeeNumber}) 계정은 대기 상태이며, 이 임시 비밀번호로 처음 로그인하면 비밀번호를 바꿔야 합니다.`}
        width={480}
        footer={
          <Button variant="primary" onClick={onClose}>
            확인
          </Button>
        }
      >
        <TemporaryPassword value={created.temporaryPassword} />
      </Modal>
    )
  }

  // 1) 입력
  return (
    <Modal
      open
      onClose={close}
      title="사용자 추가"
      description="등록하면 임시 비밀번호가 발급되고, 첫 로그인 때 비밀번호를 바꿔야 합니다."
      width={600}
      footer={
        <>
          <Button onClick={close} disabled={createUser.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!filled || employeeNumberInvalid || mismatch}
            busy={createUser.isPending}
          >
            등록
          </Button>
        </>
      }
    >
      {error && !duplicate && <Notice tone="danger">{error.message}</Notice>}
      {/* 등록 버튼은 footer에 있어서 form 속성으로 이 form과 연결함 */}
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-2 gap-x-4 gap-y-4.5"
      >
        <FormField
          label="사번"
          required
          help="등록 후에는 바꿀 수 없습니다."
          message={
            employeeNumberInvalid
              ? { tone: 'error', text: '영문과 숫자만 입력할 수 있습니다.' }
              : duplicate
                ? { tone: 'error', text: '이미 사용 중인 사번입니다.' }
                : undefined
          }
        >
          <Input
            value={form.employeeNumber}
            // 소문자로 입력해도 대문자로 받음
            onChange={(event) =>
              change({ employeeNumber: event.target.value.toUpperCase() })
            }
            placeholder="예) HQ010"
            maxLength={20}
            data-autofocus
          />
        </FormField>
        <FormField label="이름" required>
          <Input
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
            maxLength={MAX_NAME}
          />
        </FormField>
        <FormField label="소속" required help="본사 또는 활성 지점">
          <Select
            options={tenancyOptions}
            value={form.tenancy}
            onChange={(value) => change({ tenancy: value })}
            placeholder="선택"
          />
        </FormField>
        <FormField
          label="역할"
          required
          message={
            mismatch
              ? {
                  tone: 'error',
                  text:
                    tenancy?.type === 'BRANCH'
                      ? '지점 소속은 지점장, 지점 담당자만 고를 수 있습니다.'
                      : '본사 소속은 지점 역할을 고를 수 없습니다.',
                }
              : undefined
          }
        >
          <Select
            options={ROLE_OPTIONS}
            value={form.role}
            onChange={(value) => change({ role: value })}
            placeholder="선택"
          />
        </FormField>
        <FormField label="직급" help="선택 입력">
          <Input
            value={form.position}
            onChange={(event) => change({ position: event.target.value })}
            placeholder="예) 대리"
            maxLength={20}
          />
        </FormField>
      </form>
      {form.role === 'ADMIN' && (
        <Notice tone="warn">
          관리자 권한은 신중히 부여하세요. 모든 사용자와 데이터를 관리할 수
          있습니다.
        </Notice>
      )}

      {askDiscard && (
        <Modal
          open
          onClose={() => setAskDiscard(false)}
          title="작성 중인 내용이 사라집니다"
          description="입력한 내용을 버리고 닫을까요?"
          width={420}
          footer={
            <>
              <Button onClick={() => setAskDiscard(false)}>계속 작성</Button>
              <Button variant="danger" onClick={onClose}>
                닫기
              </Button>
            </>
          }
        />
      )}
    </Modal>
  )
}
