import { Icon } from '../icon/Icon'
import { OptionMenu, type FilterOption } from './OptionMenu'

type SortMenuProps = {
  /** 선택지 (값은 화면이 정함, 예: totalAmount,desc, 빈 값은 기본 정렬) */
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
}

/**
 * 정렬 버튼: "정렬: 요청일 최신순"처럼 지금 정렬을 보여 주고, 누르면 필터와 같은 모양의 목록
 * - 기본 정렬이 늘 있어서 파랑(적용됨)이나 해제 x는 없음
 * - 목록 오른쪽 끝에 놓이므로 펼친 목록도 오른쪽 끝을 맞춤
 */
export function SortMenu({ options, value, onChange }: SortMenuProps) {
  const current = options.find((option) => option.value === value)
  return (
    <OptionMenu
      label="정렬"
      options={options}
      isSelected={(option) => option.value === value}
      onSelect={onChange}
      align="end"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className="flex items-center gap-1 rounded-ctl border border-line bg-card py-2 pr-2.5 pl-3 text-body whitespace-nowrap text-text hover:bg-fog"
        >
          <span className="text-sub">정렬:</span>
          {current?.label ?? options[0]?.label}
          <Icon
            name="chevDown"
            size={14}
            strokeWidth={2}
            className="text-sub"
          />
        </button>
      )}
    />
  )
}
