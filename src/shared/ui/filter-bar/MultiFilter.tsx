import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from '../button/Button'
import { Checkbox } from '../checkbox/Checkbox'
import { Icon } from '../icon/Icon'
import type { FilterOption } from './FilterBar'

export type MultiFilterItem = {
  key: string
  label: string
  options: FilterOption[]
  /** 고른 값들, 비어 있으면 전체 */
  values: string[]
  onChange: (values: string[]) => void
}

// 선택지가 이보다 많으면 목록 위에 찾기 칸을 보여 줌
const SEARCH_THRESHOLD = 8

/**
 * 여러 개를 고르는 필터 버튼 (예: 창고 여러 개)
 * - 누르면 체크 목록이 펼쳐지고, 고를 때마다 바로 적용 (목록은 열린 채로)
 * - 바깥을 누르거나 Esc를 누르면 닫힘
 */
export function MultiFilter({ filter }: { filter: MultiFilterItem }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  const toggleOpen = () => {
    setOpen((prev) => !prev)
    setSearch('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return
    setOpen(false)
    rootRef.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
  }

  const toggle = (value: string, checked: boolean) =>
    filter.onChange(
      checked
        ? [...filter.values, value]
        : filter.values.filter((item) => item !== value),
    )

  const keyword = search.trim().toLowerCase()
  const visible = keyword
    ? filter.options.filter(
        (option) =>
          option.label.toLowerCase().includes(keyword) ||
          option.value.toLowerCase().includes(keyword),
      )
    : filter.options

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
    <div
      ref={rootRef}
      className="relative inline-flex"
      onKeyDown={handleKeyDown}
    >
      {summary ? (
        <div className="flex items-center rounded-ctl border border-tintLine bg-tint text-body text-blueD">
          <button
            type="button"
            onClick={toggleOpen}
            aria-expanded={open}
            aria-haspopup="dialog"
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
          onClick={toggleOpen}
          aria-expanded={open}
          aria-haspopup="dialog"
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
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`${filter.label} 선택`}
          className="absolute top-full left-0 z-20 mt-1.5 flex w-64 flex-col rounded-ctl border border-line bg-card shadow-lg"
        >
          {filter.options.length > SEARCH_THRESHOLD && (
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
          <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto px-3 py-2.5">
            {visible.length === 0 ? (
              <span className="text-caption text-ter">
                찾는 항목이 없습니다.
              </span>
            ) : (
              visible.map((option) => (
                <Checkbox
                  key={option.value}
                  checked={filter.values.includes(option.value)}
                  onChange={(checked) => toggle(option.value, checked)}
                >
                  {option.label}
                </Checkbox>
              ))
            )}
          </div>
          <div className="flex items-center justify-between border-t border-line px-3 py-2">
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
          </div>
        </div>
      )}
    </div>
  )
}
