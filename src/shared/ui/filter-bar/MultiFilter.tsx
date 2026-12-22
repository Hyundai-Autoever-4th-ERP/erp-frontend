import { Button } from '../button/Button'
import { Icon } from '../icon/Icon'
import { OptionMenu, type FilterOption } from './OptionMenu'

export type MultiFilterItem = {
  key: string
  label: string
  options: FilterOption[]
  /** 고른 값들, 비어 있으면 전체 */
  values: string[]
  onChange: (values: string[]) => void
}

/**
 * 여러 개를 고르는 필터 버튼 (예: 창고 여러 개)
 * - 모양은 하나 고르는 필터와 같음 (OptionMenu 공통), 고른 항목은 오른쪽 체크
 * - 고를 때마다 바로 적용하고 목록은 열린 채로, 아래 줄에 고른 개수와 선택 해제
 */
export function MultiFilter({ filter }: { filter: MultiFilterItem }) {
  const toggle = (value: string) =>
    filter.onChange(
      filter.values.includes(value)
        ? filter.values.filter((item) => item !== value)
        : [...filter.values, value],
    )

  // 적용된 값 표시: 1개면 이름, 여러 개면 "첫 이름 외 N"
  const first = filter.options.find(
    (option) => option.value === filter.values[0],
  )
  const summary =
    filter.values.length === 0
      ? undefined
      : filter.values.length === 1
        ? (first?.label ?? filter.values[0])
        : `${first?.label ?? filter.values[0]} 외 ${filter.values.length - 1}`

  return (
    <OptionMenu
      label={filter.label}
      options={filter.options}
      isSelected={(option) => filter.values.includes(option.value)}
      onSelect={toggle}
      multiple
      footer={
        <>
          <span className="text-caption text-sub">
            {filter.values.length === 0
              ? '전체'
              : `${filter.values.length}개 선택`}
          </span>
          <Button
            variant="link"
            size="sm"
            disabled={filter.values.length === 0}
            onClick={() => filter.onChange([])}
          >
            선택 해제
          </Button>
        </>
      }
      trigger={(props) =>
        summary ? (
          <div className="flex items-center rounded-ctl border border-tintLine bg-tint text-body text-blueD">
            <button
              type="button"
              {...props}
              className="py-2 pl-3 whitespace-nowrap"
            >
              {filter.label}: <span className="font-medium">{summary}</span>
            </button>
            <button
              type="button"
              aria-label={`${filter.label} 필터 해제`}
              onClick={() => filter.onChange([])}
              className="py-2 pr-2.5 pl-1"
            >
              <Icon name="x" size={14} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            {...props}
            className="flex items-center gap-1 rounded-ctl border border-line bg-card py-2 pr-2.5 pl-3 text-body whitespace-nowrap text-text hover:bg-fog"
          >
            {filter.label}
            <Icon
              name="chevDown"
              size={14}
              strokeWidth={2}
              className="text-sub"
            />
          </button>
        )
      }
    />
  )
}
