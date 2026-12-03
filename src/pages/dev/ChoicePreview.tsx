import { useState } from 'react'
import { Checkbox } from '@/shared/ui/checkbox/Checkbox'
import { FormField } from '@/shared/ui/form-field/FormField'
import { RadioGroup } from '@/shared/ui/radio-group/RadioGroup'
import { Select } from '@/shared/ui/select/Select'
import { Textarea } from '@/shared/ui/textarea/Textarea'

type Unit = 'EA' | 'SET' | 'L'
type Role = 'HQ_MANAGER' | 'HQ_STAFF'

// 미리보기용 선택 부품 - 부품 등록(단위, 분류), 사용자 등록(역할), 재고 조정(사유) 모양
export function ChoicePreview() {
  const [unit, setUnit] = useState<Unit | ''>('SET')
  const [category, setCategory] = useState('')
  const [memo, setMemo] = useState('11/26 정기 실사 결과 2개 부족 확인')
  const [role, setRole] = useState<Role | ''>('HQ_STAFF')
  const [keepCreating, setKeepCreating] = useState(false)
  const [confirmed, setConfirmed] = useState(true)

  return (
    <div className="grid grid-cols-2 items-start gap-8">
      <div className="flex flex-col gap-4">
        <FormField label="단위" required help="EA, SET, L 중 선택">
          <Select
            options={[
              { value: 'EA', label: 'EA' },
              { value: 'SET', label: 'SET' },
              { value: 'L', label: 'L' },
            ]}
            value={unit}
            onChange={setUnit}
          />
        </FormField>
        <FormField
          label="분류"
          required
          message={
            category === ''
              ? { tone: 'error', text: '분류를 선택하세요.' }
              : undefined
          }
        >
          <Select
            placeholder="선택"
            options={[
              { value: 'brake', label: '제동' },
              { value: 'engine', label: '엔진' },
              { value: 'electric', label: '전기', disabled: true },
            ]}
            value={category}
            onChange={setCategory}
          />
        </FormField>
        <FormField label="소속">
          <Select
            options={[{ value: 'HQ', label: '본사' }]}
            value="HQ"
            onChange={() => {}}
            disabled
          />
        </FormField>
        <FormField label="상세 메모" required>
          <Textarea
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            maxLength={200}
            placeholder="조정 사유를 자세히 적어 주세요."
          />
        </FormField>
      </div>

      <div className="flex flex-col gap-4">
        <RadioGroup
          label="역할"
          required
          help="본사 소속은 본사 역할만 고를 수 있습니다."
          options={[
            {
              value: 'HQ_MANAGER',
              label: '본사 매니저',
              description: '승인, 조정, 창고와 공급사 관리',
            },
            {
              value: 'HQ_STAFF',
              label: '본사 담당자',
              description: '부품 등록, 구매주문, 출고 처리',
            },
          ]}
          value={role}
          onChange={setRole}
        />
        <Checkbox checked={keepCreating} onChange={setKeepCreating}>
          등록 후 계속 등록
        </Checkbox>
        <Checkbox checked={confirmed} onChange={setConfirmed}>
          모든 품목의 수량이 출고 수량과 일치함을 확인했습니다.
        </Checkbox>
        <Checkbox checked={false} onChange={() => {}} disabled>
          비활성 체크박스
        </Checkbox>
        <p className="text-caption text-sub">
          단위: {unit || '(없음)'}, 분류: {category || '(없음)'}, 역할:{' '}
          {role || '(없음)'}
        </p>
      </div>
    </div>
  )
}
