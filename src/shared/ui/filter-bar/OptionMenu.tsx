import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { TriggerProps } from '../dropdown-menu/DropdownMenu'
import { Icon } from '../icon/Icon'

export type FilterOption = { value: string; label: string }

type OptionMenuProps = {
  /** 메뉴 이름 (찾기 칸 안내, 읽기 도구용 이름), 예: 공급사 */
  label: string
  options: FilterOption[]
  /** 고른 항목인지 (오른쪽 체크와 파란 글자) */
  isSelected: (option: FilterOption) => boolean
  onSelect: (value: string) => void
  /** 메뉴를 여는 버튼을 그린다, 받은 props를 button에 {...props}로 넣는다 */
  trigger: (props: TriggerProps) => ReactNode
  /** 여러 개 고르기: 골라도 닫지 않음 */
  multiple?: boolean
  /** 목록 아래 줄 (예: 2개 선택, 선택 해제) */
  footer?: ReactNode
  /** 버튼 기준 펼치는 방향, end: 오른쪽 끝을 맞춘다 (화면 오른쪽 버튼) */
  align?: 'start' | 'end'
}

// 이보다 선택지가 많으면 목록 위에 찾기 칸을 보여 줌
const SEARCH_THRESHOLD = 8

// 목록 안의 항목 버튼들 (방향키 이동, 처음 초점)
function itemsIn(list: HTMLElement | null) {
  return Array.from(
    list?.querySelectorAll<HTMLButtonElement>('[aria-checked]') ?? [],
  )
}

/**
 * 목록 화면의 드롭다운 공통 모양 (하나 고르는 필터, 여러 개 고르는 필터, 정렬)
 * - 긴 이름은 한 줄로 자르고 마우스를 올리면 전체
 * - 선택지가 많으면 찾기 칸, 목록은 정해진 높이 안에서 스크롤
 * - 바깥을 누르거나 Esc, Tab을 누르면 닫힘, 위아래 방향키로 항목 이동
 */
export function OptionMenu({
  label,
  options,
  isSelected,
  onSelect,
  trigger,
  multiple = false,
  footer,
  align = 'start',
}: OptionMenuProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchable = options.length > SEARCH_THRESHOLD
  const itemRole = multiple ? 'menuitemcheckbox' : 'menuitemradio'

  useEffect(() => {
    if (!open) return
    // 찾기 칸이 없으면 고른 항목 (없으면 첫 항목)에 초점
    if (!searchable) {
      const all = itemsIn(listRef.current)
      ;(all.find((item) => item.ariaChecked === 'true') ?? all[0])?.focus()
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open, searchable])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      rootRef.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const all = itemsIn(listRef.current)
    // 찾기 칸에서 아래 방향키를 누르면 첫 항목으로
    const current = all.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next = current === -1 ? 0 : (current + step + all.length) % all.length
    all[next]?.focus()
  }

  const keyword = search.trim().toLowerCase()
  const visible = keyword
    ? options.filter(
        (option) =>
          option.label.toLowerCase().includes(keyword) ||
          option.value.toLowerCase().includes(keyword),
      )
    : options

  return (
    <div
      ref={rootRef}
      className="relative inline-flex"
      onKeyDown={open ? handleKeyDown : undefined}
    >
      {trigger({
        onClick: () => {
          setOpen((prev) => !prev)
          setSearch('')
        },
        'aria-expanded': open,
        'aria-haspopup': 'menu',
      })}
      {open && (
        <div
          role="menu"
          aria-label={`${label} 선택`}
          className={`absolute top-full z-20 mt-1.5 flex w-72 flex-col rounded-ctl border border-line bg-card shadow-lg ${align === 'end' ? 'right-0' : 'left-0'}`}
        >
          {searchable && (
            <div className="border-b border-line p-2">
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`${label} 찾기`}
                aria-label={`${label} 찾기`}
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
                const checked = isSelected(option)
                return (
                  <button
                    key={option.value}
                    type="button"
                    role={itemRole}
                    aria-checked={checked}
                    title={option.label}
                    onClick={() => {
                      if (!multiple) setOpen(false)
                      onSelect(option.value)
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
          {footer && (
            <div className="flex items-center justify-between border-t border-line px-3 py-2">
              {footer}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
