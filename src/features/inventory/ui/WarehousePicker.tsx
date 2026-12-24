import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { Button } from '@/shared/ui/button/Button'
import { Input } from '@/shared/ui/input/Input'
import { WAREHOUSE_TYPE_LABEL } from '../model/labels'
import type { Warehouse } from '../model/types'

type WarehousePickerProps = {
  /** 고를 수 있는 창고 (활성 창고만) */
  warehouses: Warehouse[]
  /** 고른 창고 코드, 안 골랐으면 '' */
  value: string
  onChange: (code: string) => void
  disabled?: boolean
}

// 목록 최대 높이 (px), 아래 공간이 이보다 좁고 위가 더 넓으면 위로 펼침
const LIST_MAX_HEIGHT = 280
// 화면 끝과 목록 사이 여백 (px)
const VIEWPORT_GAP = 16

// 본사 창고를 먼저 보여 줌
const GROUPS = [
  { type: 'HQ', label: '본사 창고' },
  { type: 'BRANCH', label: '지점 창고' },
] as const

/**
 * 창고 검색 선택 칸 (재고 조정처럼 창고가 많을 때, 브라우저 기본 select는 목록이 화면 전체로 펼쳐짐)
 * - 창고명이나 코드를 입력하면 걸러지고, 본사 창고와 지점 창고로 묶어 보여 줌
 * - 위아래 화살표로 고르고 Enter로 선택, Esc로 목록만 닫기
 * - 고르면 부품 칸처럼 회색 상자로 보여 주고, 변경을 누르면 다시 검색
 * - 목록은 화면 기준 위치(fixed)로 그려서 모달 본문 스크롤 영역에 잘리지 않음
 */
export function WarehousePicker({
  warehouses,
  value,
  onChange,
  disabled = false,
}: WarehousePickerProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  // 키보드로 가리키고 있는 순번 (묶음 순서대로 펼친 목록 기준)
  const [activeIndex, setActiveIndex] = useState(0)
  const [position, setPosition] = useState<CSSProperties>({})
  // 변경을 눌러 검색 칸이 다시 나오면 바로 커서를 둠
  const [focusOnMount, setFocusOnMount] = useState(false)

  const term = keyword.trim().toLowerCase()
  const matched = term
    ? warehouses.filter(
        (warehouse) =>
          warehouse.name.toLowerCase().includes(term) ||
          warehouse.code.toLowerCase().includes(term),
      )
    : warehouses
  const groups = GROUPS.map((group) => ({
    ...group,
    items: matched.filter((warehouse) => warehouse.type === group.type),
  })).filter((group) => group.items.length > 0)
  const flat = groups.flatMap((group) => group.items)

  // 열려 있는 동안 바깥이 스크롤되거나 화면 크기가 바뀌면 닫음 (자리가 어긋나지 않게)
  useEffect(() => {
    if (!open) return
    const close = (event: Event) => {
      if (listRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  // 키보드로 옮긴 항목이 목록 밖이면 보이게 스크롤
  useEffect(() => {
    if (!open) return
    document
      .getElementById(`${listId}-${activeIndex}`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex, listId])

  // 목록을 열 때 칸 위아래 남은 공간을 재서 방향과 높이를 정함
  const openList = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (rect) {
      const below = window.innerHeight - rect.bottom - VIEWPORT_GAP
      const above = rect.top - VIEWPORT_GAP
      const up = below < LIST_MAX_HEIGHT && above > below
      setPosition({
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(Math.min(LIST_MAX_HEIGHT, up ? above : below), 120),
        ...(up
          ? { bottom: window.innerHeight - rect.top + 4 }
          : { top: rect.bottom + 4 }),
      })
    }
    setOpen(true)
  }

  const pick = (warehouse: Warehouse) => {
    onChange(warehouse.code)
    setKeyword('')
    setActiveIndex(0)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) openList()
      else setActiveIndex((index) => Math.min(index + 1, flat.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      // 폼 제출로 이어지지 않게 막고, 가리키는 창고를 고름
      event.preventDefault()
      if (open && flat[activeIndex]) pick(flat[activeIndex])
    } else if (event.key === 'Escape' && open) {
      // 목록만 닫고 모달은 그대로 둠
      event.preventDefault()
      setOpen(false)
    }
  }

  // 고른 상태: 창고 목록을 아직 불러오는 중이면 코드만 보여 줌
  if (value !== '') {
    const selected = warehouses.find((warehouse) => warehouse.code === value)
    return (
      <div className="flex items-center gap-3 rounded-ctl border border-line bg-fog px-3 py-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body text-ink">
            {selected?.name ?? value}
          </span>
          <span className="text-caption text-sub">
            {selected
              ? `${WAREHOUSE_TYPE_LABEL[selected.type]} 창고, ${selected.code}`
              : value}
          </span>
        </div>
        <Button
          variant="link"
          size="sm"
          disabled={disabled}
          onClick={() => {
            setFocusOnMount(true)
            onChange('')
          }}
        >
          변경
        </Button>
      </div>
    )
  }

  return (
    <div ref={rootRef}>
      <Input
        icon="search"
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value)
          setActiveIndex(0)
          openList()
        }}
        onFocus={openList}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder="창고명 또는 창고 코드로 검색"
        disabled={disabled}
        autoFocus={focusOnMount}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && flat[activeIndex] ? `${listId}-${activeIndex}` : undefined
        }
        autoComplete="off"
      />
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          style={position}
          className="fixed z-50 overflow-y-auto rounded-ctl border border-line bg-card py-1 shadow-lg"
        >
          {flat.length === 0 ? (
            <li className="px-3 py-2.5 text-body text-sub">
              검색 결과가 없습니다.
            </li>
          ) : (
            groups.map((group) => (
              <li key={group.type} role="presentation">
                <div
                  aria-hidden="true"
                  className="px-3 pt-2 pb-1 text-caption text-sub"
                >
                  {group.label} {group.items.length}
                </div>
                <ul role="group" aria-label={group.label}>
                  {group.items.map((warehouse) => {
                    const index = flat.indexOf(warehouse)
                    return (
                      <li
                        key={warehouse.code}
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={index === activeIndex}
                        // 입력창이 먼저 닫히지 않게 mousedown에서 기본 동작(포커스 이동)을 막음
                        onMouseDown={(event) => {
                          event.preventDefault()
                          pick(warehouse)
                        }}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 ${index === activeIndex ? 'bg-hover' : ''}`}
                      >
                        <span className="truncate text-body text-text">
                          {warehouse.name}
                        </span>
                        <span className="shrink-0 text-caption text-sub tabular-nums">
                          {warehouse.code}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
