import type { ReactNode } from 'react'
import { Button } from '../button/Button'
import { DropdownMenu, type TriggerProps } from '../dropdown-menu/DropdownMenu'
import { Icon } from '../icon/Icon'
import { MultiFilter, type MultiFilterItem } from './MultiFilter'

export type FilterOption = { value: string; label: string }

export type FilterItem = {
  key: string
  label: string
  /** 적용된 값의 표시 이름, 있으면 파랑(적용됨)으로 보인다 */
  value?: string
  /** 고를 수 있는 값 목록, 필터 버튼을 누르면 드롭다운으로 펼친다 */
  options: FilterOption[]
  /** 목록에서 값을 골랐을 때 */
  onSelect: (value: string) => void
  /** 적용된 필터의 x를 눌렀을 때 */
  onClear?: () => void
}

/** 켜고 끄는 필터 (예: 지연만 보기), 켜면 파랑(적용됨) */
export type FilterToggle = {
  key: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

type FilterBarProps = {
  search?: {
    value: string
    onChange: (value: string) => void
    placeholder: string
    /** px, 기본 280 */
    width?: number
  }
  filters?: FilterItem[]
  /** 여러 개를 고르는 필터 (예: 창고), 한 개짜리 필터 앞에 놓임 */
  multiFilters?: MultiFilterItem[]
  /** 켜고 끄는 필터, 한 개짜리 필터 뒤에 놓임 */
  toggles?: FilterToggle[]
  /** 검색어와 필터를 모두 비운다, 적용된 것이 있을 때만 버튼이 보인다 */
  onResetAll?: () => void
  /** 오른쪽 끝 자리 (정렬 선택, 내려받기 버튼 등) */
  right?: ReactNode
}

/**
 * 검색과 필터 줄
 * - 값은 화면이 들고 있고, 바뀐 값은 조회 조건이 된다
 * - 검색어를 글자마다 바로 조회하지 않게 늦추는 일(디바운스) -> 화면에서 진행
 */
export function FilterBar({
  search,
  filters = [],
  multiFilters = [],
  toggles = [],
  onResetAll,
  right,
}: FilterBarProps) {
  const appliedCount =
    filters.filter((filter) => filter.value).length +
    multiFilters.filter((filter) => filter.values.length > 0).length +
    toggles.filter((toggle) => toggle.checked).length +
    (search?.value ? 1 : 0)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {search && (
        <label
          style={{ width: search.width ?? 280 }}
          className="flex items-center gap-2 rounded-ctl border border-line bg-card px-3 py-2 text-ter focus-within:border-blue"
        >
          <Icon name="search" size={16} className="shrink-0" />
          <input
            type="text"
            aria-label={search.placeholder}
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            placeholder={search.placeholder}
            className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-ter"
          />
          {search.value && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => search.onChange('')}
              className="shrink-0 text-sub"
            >
              <Icon name="x" size={14} strokeWidth={2} />
            </button>
          )}
        </label>
      )}

      {multiFilters.map((filter) => (
        <MultiFilter key={filter.key} filter={filter} />
      ))}

      {filters.map((filter) => (
        <FilterButton key={filter.key} filter={filter} />
      ))}

      {toggles.map((toggle) => (
        <FilterToggleButton key={toggle.key} toggle={toggle} />
      ))}

      {appliedCount > 0 && onResetAll && (
        <div className="flex items-center gap-2.5 px-1">
          <span className="text-caption text-sub">
            필터 {appliedCount}개 적용
          </span>
          <Button variant="link" size="sm" onClick={onResetAll}>
            전체 초기화
          </Button>
        </div>
      )}

      {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
    </div>
  )
}

// 필터 하나: 누르면 값 목록이 펼쳐진다
function FilterButton({ filter }: { filter: FilterItem }) {
  return (
    <DropdownMenu
      trigger={(props) => <FilterTrigger filter={filter} {...props} />}
      items={filter.options.map((option) => ({
        key: option.value,
        label: option.label,
        icon: option.label === filter.value ? 'check' : undefined,
        onSelect: () => filter.onSelect(option.value),
      }))}
      width={180}
    />
  )
}

function FilterTrigger({
  filter,
  ...triggerProps
}: { filter: FilterItem } & TriggerProps) {
  if (!filter.value) {
    return (
      <button
        type="button"
        {...triggerProps}
        className="flex items-center gap-1 rounded-ctl border border-line bg-card py-2 pr-2.5 pl-3 text-body whitespace-nowrap text-text hover:bg-fog"
      >
        {filter.label}
        <Icon name="chevDown" size={14} strokeWidth={2} className="text-sub" />
      </button>
    )
  }

  // 적용된 필터: 이름과 값은 다시 고르기, x는 해제, 버튼 안에 버튼 넣을 수 없어서 둘로 분리
  return (
    <div className="flex items-center rounded-ctl border border-tintLine bg-tint text-body text-blueD">
      <button
        type="button"
        {...triggerProps}
        className="py-2 pl-3 whitespace-nowrap"
      >
        {filter.label}: <span className="font-medium">{filter.value}</span>
      </button>
      <button
        type="button"
        aria-label={`${filter.label} 필터 해제`}
        onClick={filter.onClear}
        className="py-2 pr-2.5 pl-1"
      >
        <Icon name="x" size={14} strokeWidth={2} />
      </button>
    </div>
  )
}

// 켜고 끄는 필터: 누를 때마다 바로 적용, 켜지면 체크 표시와 파랑
function FilterToggleButton({ toggle }: { toggle: FilterToggle }) {
  return (
    <button
      type="button"
      aria-pressed={toggle.checked}
      onClick={() => toggle.onChange(!toggle.checked)}
      className={`flex items-center gap-1.5 rounded-ctl border py-2 pr-3 pl-2.5 text-body whitespace-nowrap ${toggle.checked ? 'border-tintLine bg-tint font-medium text-blueD' : 'border-line bg-card text-text hover:bg-fog'}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-4 shrink-0 items-center justify-center rounded-sm ${toggle.checked ? 'bg-blue text-white' : 'border-[1.5px] border-ctlLine bg-card'}`}
      >
        {toggle.checked && <Icon name="check" size={11} strokeWidth={3} />}
      </span>
      {toggle.label}
    </button>
  )
}
