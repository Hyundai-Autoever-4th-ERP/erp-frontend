import { Modal } from '@/shared/ui/modal/Modal'
import { useUpdateVendor, useVendor } from '../api/vendors'
import type { UpdateVendorInput, Vendor, VendorSummary } from '../model/types'
import { Button } from '@/shared/ui/button/Button'
import { StateView } from '@/shared/ui/state-view/StateView'
import { useId, useState, type FormEvent } from 'react'
import { ApiError } from '@/shared/api/client'
import { formatPhone } from '@/shared/lib/format'
import { toast } from '@/shared/ui/toast/toastStore'
import { Notice } from '@/shared/ui/notice/Notice'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'

type VendorEditModalProps = {
  vendor: VendorSummary
  onClose: () => void
}

/**
 * PO-04 공급사 정보 수정 모달
 * - 목록에는 담당자, 연락처, 주소가 없어서 열 때 상세를 불러와 채움
 * - 바꾼 항목만 보내고 변동사항 없을 시 저장 버튼 눌리지 않음
 */
export function VendorEditModal({ vendor, onClose }: VendorEditModalProps) {
  const detail = useVendor(vendor.code)

  // 상세를 다 불러온 뒤 입력 칸 그림 (칸 시작값을 상세 값으로 채우려고)
  if (detail.data) {
    return <VendorEditForm vendor={detail.data} onClose={onClose} />
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="공급사 정보 수정"
      width={560}
      footer={<Button onClick={onClose}>닫기</Button>}
    >
      {detail.isError ? (
        <StateView
          icon="alert"
          tone="red"
          title="공급사 정보를 불러오지 못했습니다"
          description="잠시 후 다시 시도하세요."
          actions={<Button onClick={() => detail.refetch()}>다시 시도</Button>}
        />
      ) : (
        <p className="py-10 text-center text-body text-sub">
          공급사 정보를 불러오는 중입니다.
        </p>
      )}
    </Modal>
  )
}

function VendorEditForm({
  vendor,
  onClose,
}: {
  vendor: Vendor
  onClose: () => void
}) {
  const formId = useId()
  // 지금 값으로 칸 채우고 시작 (서버 null은 그냥 빈칸으로)
  const [name, setName] = useState(vendor.name)
  const [contactPerson, setContactPerson] = useState(vendor.contactPerson ?? '')
  const [phone, setPhone] = useState(vendor.phone ?? '')
  const [address, setAddress] = useState(vendor.address ?? '')
  const [error, setError] = useState<ApiError>()
  const updateVendor = useUpdateVendor()

  // 바뀐 항목만 모아서 보냄, 선택 칸 지우면 '' 보내서 서버 값도 비움
  const input: UpdateVendorInput = {}
  if (name.trim() !== vendor.name) input.name = name.trim()
  if (contactPerson.trim() !== (vendor.contactPerson ?? '')) {
    input.contactPerson = contactPerson.trim()
  }
  if (phone.trim() !== (vendor.phone ?? '')) input.phone = phone.trim()
  if (address.trim() !== (vendor.address ?? '')) input.address = address.trim()
  const changed = Object.keys(input).length > 0
  const filled = name.trim() !== ''

  // 입력을 고치면 지난 저장 오류는 지움
  const clearError = () => setError(undefined)

  // 저장 중에는 닫지 않음
  const close = () => {
    if (!updateVendor.isPending) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!changed || !filled || updateVendor.isPending) return

    updateVendor.mutate(
      { code: vendor.code, input },
      {
        onSuccess: (updated) => {
          toast.success(
            `${updated.name} (${updated.code}) 공급사 정보를 수정했습니다.`,
          )
          onClose()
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
    <Modal
      open
      onClose={close}
      title="공급사 정보 수정"
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={updateVendor.isPending}>
            취소
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={!changed || !filled}
            busy={updateVendor.isPending}
          >
            저장
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={84}
        items={[{ label: '공급사 코드', value: vendor.code }]}
      />

      {/* 저장 버튼은 footer에 있어서 form 속성으로 이 form이랑 연결 */}

      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-2 gap-x-4 gap-y-4.5"
      >
        <FormField label="공급사명" required className="col-span-2">
          <Input
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              clearError()
            }}
            maxLength={100}
            data-autofocus
          />
        </FormField>
        <FormField label="담당자">
          <Input
            value={contactPerson}
            onChange={(event) => {
              setContactPerson(event.target.value)
              clearError()
            }}
            maxLength={50}
          />
        </FormField>
        <FormField label="연락처">
          <Input
            value={phone}
            onChange={(event) => {
              // 숫자만 입력해도 하이픈이 자동으로 들어감
              setPhone(formatPhone(event.target.value))
              clearError()
            }}
            inputMode="tel"
            maxLength={13}
          />
        </FormField>
        <FormField label="주소" className="col-span-2">
          <Input
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              clearError()
            }}
            maxLength={200}
          />
        </FormField>
      </form>
    </Modal>
  )
}
