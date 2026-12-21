import { useId, useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { focusFirstInvalid } from '@/shared/lib/focusFirstInvalid'
import type { Role } from '@/shared/session/roles'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { Select } from '@/shared/ui/select/Select'
import { useCreateUser } from '../api/users'
import { roleOptionsFor, tenancyMismatch } from '../model/tenancy'
import type { TenancyOption, UserCredentialResult } from '../model/types'
import { TemporaryPassword } from './TemporaryPassword'

// 사번은 영문과 숫자만 (기존 사번 HQ002, BR001 모양)
const EMPLOYEE_NUMBER_PATTERN = /^[A-Z0-9]+$/
const MAX_NAME = 30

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
  // 등록을 한 번 눌렀으면 빈 필수 칸에 오류 문구
  const [submitted, setSubmitted] = useState(false)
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
  // 역할과 소속이 맞지 않는 이유 (둘 다 골랐을 때만)
  const mismatch =
    tenancy && form.role !== ''
      ? tenancyMismatch(form.role, tenancy.type)
      : undefined
  // 빈 필수 칸 (등록을 누른 뒤에 보여 줌)
  const emptyError = {
    employeeNumber:
      form.employeeNumber === '' ? '사번을 입력하세요.' : undefined,
    name: form.name.trim() === '' ? '이름을 입력하세요.' : undefined,
    tenancy: tenancy === undefined ? '소속을 고르세요.' : undefined,
    role: form.role === '' ? '역할을 고르세요.' : undefined,
  }
  const filled = Object.values(emptyError).every((error) => error === undefined)
  const emptyMessage = (error: string | undefined) =>
    submitted && error ? { tone: 'error' as const, text: error } : undefined
  const dirty = Object.entries(form).some(([, value]) => value !== '')

  // 처리 중에는 닫지 않고, 입력이 있으면 버릴지 확인한다
  const close = () => {
    if (createUser.isPending) return
    if (dirty) setAskDiscard(true)
    else onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (!filled || employeeNumberInvalid || mismatch) {
      focusFirstInvalid(event.currentTarget)
      return
    }
    if (createUser.isPending) return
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
          // 예시를 칸 안에 두면 입력한 값처럼 보여서 도움말로 (UI 리뷰)
          help="영문과 숫자, 예) HQ010. 등록 후에는 바꿀 수 없습니다."
          message={
            employeeNumberInvalid
              ? { tone: 'error', text: '영문과 숫자만 입력할 수 있습니다.' }
              : duplicate
                ? { tone: 'error', text: '이미 사용 중인 사번입니다.' }
                : emptyMessage(emptyError.employeeNumber)
          }
        >
          <Input
            value={form.employeeNumber}
            // 소문자로 입력해도 대문자로 받음
            onChange={(event) =>
              change({ employeeNumber: event.target.value.toUpperCase() })
            }
            maxLength={20}
            data-autofocus
          />
        </FormField>
        <FormField
          label="이름"
          required
          message={emptyMessage(emptyError.name)}
        >
          <Input
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
            maxLength={MAX_NAME}
          />
        </FormField>
        <FormField
          label="소속"
          required
          help="본사 또는 활성 지점"
          message={emptyMessage(emptyError.tenancy)}
        >
          <Select
            options={tenancyOptions}
            value={form.tenancy}
            // 소속을 바꿔 고른 역할이 맞지 않게 되면 역할을 비움 (다시 고르게)
            onChange={(value) => {
              const type = tenancyOptions.find(
                (option) => option.value === value,
              )?.type
              change({
                tenancy: value,
                ...(type &&
                  form.role !== '' &&
                  tenancyMismatch(form.role, type) && { role: '' }),
              })
            }}
            placeholder="선택"
          />
        </FormField>
        <FormField
          label="역할"
          required
          message={
            mismatch
              ? { tone: 'error', text: mismatch }
              : emptyMessage(emptyError.role)
          }
        >
          {/* 소속에 맞는 역할만 (본사 소속이면 지점 역할 숨김), 소속을 고르기 전에는 막아 둠 */}
          <Select
            options={roleOptionsFor(tenancy?.type)}
            value={form.role}
            onChange={(value) => change({ role: value })}
            placeholder={tenancy ? '선택' : '소속을 먼저 고르세요'}
            disabled={!tenancy}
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
