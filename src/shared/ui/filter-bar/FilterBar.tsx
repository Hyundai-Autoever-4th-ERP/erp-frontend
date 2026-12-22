import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button } from '../button/Button'
import type { TriggerProps } from '../dropdown-menu/DropdownMenu'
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

// 이보다 선택지가 많으면 목록 위에 찾기 칸을 보여 줌 (여러 개 고르는 필터와 같은 기준)
const SEARCH_THRESHOLD = 8
const OPTION_SELECTOR = '[role="menuitemradio"]'

/**
 * 필터 하나: 누르면 값 목록이 펼쳐지고, 고르면 바로 적용하고 닫힘
 * - 긴 이름은 한 줄로 자르고 마우스를 올리면 전체 (공급사, 지점 이름)
 * - 선택지가 많으면 찾기 칸, 목록은 정해진 높이 안에서 스크롤
 * - 바깥을 누르거나 Esc, Tab을 누르면 닫힘, 위아래 방향키로 항목 이동
 */
function FilterButton({ filter }: { filter: FilterItem }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchable = filter.options.length > SEARCH_THRESHOLD

  useEffect(() => {
    if (!open) return
    // 찾기 칸이 없으면 고른 항목 (없으면 첫 항목)에 초점
    if (!searchable) {
      const options = Array.from(
        listRef.current?.querySelectorAll<HTMLButtonElement>(OPTION_SELECTOR) ??
          [],
      )
      ;(
        options.find((option) => option.ariaChecked === 'true') ?? options[0]
      )?.focus()
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open, searchable])

  const focusTrigger = () =>
    rootRef.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      focusTrigger()
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const options = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>(OPTION_SELECTOR) ??
        [],
    )
    // 찾기 칸에서 아래 방향키를 누르면 첫 항목으로
    const current = options.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next =
      current === -1 ? 0 : (current + step + options.length) % options.length
    options[next]?.focus()
  }

  const keyword = search.trim().toLowerCase()
  const visible = keyword
    ? filter.options.filter(
        (option) =>
          option.label.toLowerCase().includes(keyword) ||
          option.value.toLowerCase().includes(keyword),
      )
    : filter.options

  return (
    <div
      ref={rootRef}
      className="relative inline-flex"
      onKeyDown={open ? handleKeyDown : undefined}
    >
      <FilterTrigger
        filter={filter}
        onClick={() => {
          setOpen((prev) => !prev)
          setSearch('')
        }}
        aria-expanded={open}
        aria-haspopup="menu"
      />
      {open && (
        <div
          role="menu"
          aria-label={`${filter.label} 선택`}
          className="absolute top-full left-0 z-20 mt-1.5 flex w-72 flex-col rounded-ctl border border-line bg-card shadow-lg"
        >
          {searchable && (
            <div className="border-b border-line p-2">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`${filter.label} 찾기`}
                aria-label={`${filter.label} 찾기`}
                autoFocus
                className="w-full rounded-badge border border-line px-2.5 py-1.5 text-body outline-none focus:border-blue"
              />
            </div>
          )}
          <div
            ref={listRef}
            className="flex max-h-72 flex-col gap-0.5 overflow-y-auto p-1.5"
          >
            {visible.length === 0 ? (
              <span className="px-2.5 py-2 text-caption text-ter">
                찾는 항목이 없습니다.
              </span>
            ) : (
              visible.map((option) => {
                const checked = option.label === filter.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={checked}
                    title={option.label}
                    onClick={() => {
                      setOpen(false)
                      filter.onSelect(option.value)
                    }}
                    className={`flex w-full shrink-0 items-center gap-2 rounded-badge px-2.5 py-2 text-left text-body outline-none hover:bg-hover focus-visible:bg-hover ${checked ? 'font-medium text-blueD' : 'text-text'}`}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {option.label}
                    </span>
                    {checked && (
                      <Icon
                        name="check"
                        size={15}
                        strokeWidth={2}
                        className="shrink-0"
                      />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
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
