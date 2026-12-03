import { useState } from 'react'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'
import { NumberInput } from '@/shared/ui/input/NumberInput'
import { PasswordInput } from '@/shared/ui/input/PasswordInput'

// 미리보기용 입력 칸 - 왼쪽은 AU-01 로그인, 오른쪽은 여러 상태 모음
export function FormPreview() {
  const [employeeNumber, setEmployeeNumber] = useState('')
  const [password, setPassword] = useState('')
  const [price, setPrice] = useState<number | undefined>(58000)

  return (
    <div className="grid grid-cols-2 items-start gap-8">
      <div className="flex flex-col gap-4">
        <FormField label="사번" required help="본사 HQ001, 지점 BR001 형식">
          <Input
            value={employeeNumber}
            onChange={(event) => setEmployeeNumber(event.target.value)}
            placeholder="사번"
            autoComplete="username"
          />
        </FormField>
        <FormField label="비밀번호" required>
          <PasswordInput
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="비밀번호"
            autoComplete="current-password"
          />
        </FormField>
      </div>

      <div className="flex flex-col gap-4">
        <FormField
          label="창고명"
          required
          message={{ tone: 'error', text: '창고명을 입력하세요.' }}
        >
          <Input placeholder="창고명" />
        </FormField>
        <FormField
          label="새 비밀번호 확인"
          message={{ tone: 'success', text: '비밀번호가 일치합니다.' }}
        >
          <PasswordInput defaultValue="gangnam26" />
        </FormField>
        <FormField label="사번" help="사번은 바꿀 수 없습니다.">
          <Input
            defaultValue="HQ002"
            disabled
            suffix={<Icon name="lock" size={14} className="text-ter" />}
          />
        </FormField>
        <FormField label="단가">
          <NumberInput
            value={price}
            onChange={setPrice}
            suffix={<span className="text-body text-sub">원</span>}
          />
        </FormField>
        <Input icon="search" placeholder="아이콘이 있는 입력창 (라벨 없음)" />
      </div>
    </div>
  )
}
