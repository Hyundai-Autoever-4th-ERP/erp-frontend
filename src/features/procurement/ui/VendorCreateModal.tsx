import { ApiError } from '@/shared/api/client'
import { focusFirstInvalid } from '@/shared/lib/focusFirstInvalid'
import { formatPhone } from '@/shared/lib/format'
import { useId, useState, type FormEvent } from 'react'
import { useCreateVendor } from '../api/vendors'
import { toast } from '@/shared/ui/toast/toastStore'
import { Notice } from '@/shared/ui/notice/Notice'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { Button } from '@/shared/ui/button/Button'
import { Modal } from '@/shared/ui/modal/Modal'

// 공급사 코드 = VD- + 숫자 3자리 (예: VD-007)
const CODE_PREFIX = 'VD-'
const CODE_NUMBER_LENGTH = 3

type FormValues = {
  /** 앞자리를 뺀 숫자 3자리 */
  codeNumber: string
  name: string
  contactPerson: string
  phone: string
  address: string
}

const EMPTY_FORM: FormValues = {
  codeNumber: '',
  name: '',
  contactPerson: '',
  phone: '',
  address: '',
}

type VendorCreateModalProps = {
  onClose: () => void
}

/**
 * PO-04m 공급사 등록 모달
 * - 코드와 공급사명은 필수 (등록을 누르면 빈 칸에 오류 문구), 담당자 연락처 주소는 선택
 * - 같은 코드가 이미 있으면 코드 칸 아래 오류 표시
 */
export function VendorCreateModal({ onClose }: VendorCreateModalProps) {
  const formId = useId()
  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  const [error, setError] = useState<ApiError>()
  // 등록을 한 번 눌렀으면 빈 필수 칸에 오류 문구
  const [submitted, setSubmitted] = useState(false)
  const createVendor = useCreateVendor()

  // 입력 수정 시 지난 등록 오류는 삭제
  const change = (patch: Partial<FormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setError(undefined)
  }

  const duplicate = error?.code === 'VENDOR_CODE_DUPLICATED'
  const codeError =
    form.codeNumber.length !== CODE_NUMBER_LENGTH
      ? `숫자 ${CODE_NUMBER_LENGTH}자리를 입력하세요.`
      : undefined
  const nameError =
    form.name.trim() === '' ? '공급사명을 입력하세요.' : undefined
  const filled = !codeError && !nameError

  // 등록 중에는 닫지 않음 (요청 결과 놓치지 않게)
  const close = () => {
    if (!createVendor.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (!filled) {
      focusFirstInvalid(event.currentTarget)
      return
    }
    if (createVendor.isPending) return

    createVendor.mutate(
      {
        code: CODE_PREFIX + form.codeNumber,
        name: form.name.trim(),
        // 선택 칸은 비어 있으면 보내지 않음
        contactPerson: form.contactPerson.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      },
      {
        onSuccess: (vendor) => {
          toast.success(
            `${vendor.name} (${vendor.code}) 공급사를 등록했습니다.`,
          )
          onClose()
        },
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

  return (
    <Modal
      open
      onClose={close}
      title="공급사 등록"
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={createVendor.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            busy={createVendor.isPending}
          >
            등록
          </Button>
        </>
      }
    >
      {error && !duplicate && <Notice tone="danger">{error.message}</Notice>}
      {/* 등록 버튼은 footer에 있어서 form 속성으로 이 form과 연결 */}
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-2 gap-x-4 gap-y-4.5"
      >
        <FormField
          label="공급사 코드"
          required
          help="숫자 3자리, 등록 후 바꿀 수 없습니다."
          message={
            duplicate
              ? { tone: 'error', text: error.message }
              : submitted && codeError
                ? { tone: 'error', text: codeError }
                : undefined
          }
        >
          <Input
            leading={CODE_PREFIX}
            value={form.codeNumber}
            // 숫자가 아닌 글자 지우고 3자리까지만 받기
            onChange={(event) =>
              change({
                codeNumber: event.target.value
                  .replace(/\D/g, '')
                  .slice(0, CODE_NUMBER_LENGTH),
              })
            }
            inputMode="numeric"
            maxLength={CODE_NUMBER_LENGTH}
            placeholder="007"
            data-autofocus
          />
        </FormField>
        <FormField
          label="공급사명"
          required
          message={
            submitted && nameError
              ? { tone: 'error', text: nameError }
              : undefined
          }
        >
          <Input
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
            placeholder="예) 대성정밀"
            maxLength={100}
          />
        </FormField>
        <FormField label="담당자">
          <Input
            value={form.contactPerson}
            onChange={(event) => change({ contactPerson: event.target.value })}
            placeholder="예) 윤가영"
            maxLength={50}
          />
        </FormField>
        <FormField label="연락처">
          <Input
            value={form.phone}
            // 숫자만 입력해도 하이픈이 자동으로 들어감
            onChange={(event) =>
              change({ phone: formatPhone(event.target.value) })
            }
            placeholder="예) 031-888-1234"
            inputMode="tel"
            maxLength={13}
          />
        </FormField>
        <FormField label="주소" className="col-span-2">
          <Input
            value={form.address}
            onChange={(event) => change({ address: event.target.value })}
            placeholder="예) 경기도 화성시 남양읍"
            maxLength={200}
          />
        </FormField>
      </form>
    </Modal>
  )
}
