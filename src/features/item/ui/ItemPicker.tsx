import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Item } from '../model/types'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { useItems } from '../api/items'
import { formatNumber } from '@/shared/lib/format'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'

type ItemPickerProps = {
  /** 부품 고르면 호출 */
  onPick: (item: Item) => void
  placeholder?: string
  /** 여러 개 연속 추가: 고른 뒤에도 검색어와 목록을 그대로 둠 (없으면 고를 때마다 비우고 닫음) */
  keepOpen?: boolean
  /** 이미 넣은 부품 SKU: 목록에 "추가됨"으로 표시하고 다시 고를 수 없음 */
  addedSkus?: readonly string[]
}

// 한 번에 보여 줄 검색 결과 수
const RESULT_SIZE = 8
// 결과 목록 최대 높이 (px), 아래 공간이 이보다 좁고 위가 더 넓으면 위로 펼침
const LIST_MAX_HEIGHT = 320
// 화면 끝과 목록 사이 여백 (px)
const VIEWPORT_GAP = 16
// 연속 추가에서 아래로 펼칠 최소 높이 (px, 결과 2줄 정도, 더 좁으면 위로)
const KEEP_OPEN_MIN_HEIGHT = 120

/**
 * 부품 검색 상자: SKU나 부품명을 입력하면 아래에 활성 부품 목록이 펼쳐짐
 * - 위아래 화살표로 고르고 Enter로 추가, Esc로 닫기
 * - 마우스로 눌러도 추가
 * - keepOpen이면 고른 뒤에도 목록이 열려 있어 이어서 고를 수 있음 (주문 품목 입력)
 */
export function ItemPicker({
  onPick,
  placeholder = 'SKU 또는 부품명으로 검색해 추가',
  keepOpen = false,
  addedSkus = [],
}: ItemPickerProps) {
  const listId = useId()
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  // 키보드로 가리키고 있는 결과 순번
  const [activeIndex, setActiveIndex] = useState(0)
  // 목록을 펼칠 방향과 높이 (검색 칸이 화면 아래쪽이면 위로)
  const [placement, setPlacement] = useState({
    up: false,
    maxHeight: LIST_MAX_HEIGHT,
  })
  const rootRef = useRef<HTMLDivElement>(null)

  // 입력 멈추고 0.3초 뒤에 조회, 비활성 부품은 빼고 찾음
  const q = useDebouncedValue(keyword.trim()) || undefined
  const { data, isPending } = useItems({
    q,
    active: true,
    page: 0,
    size: RESULT_SIZE,
  })
  const items = data?.content ?? []

  // 목록을 열 때 검색 칸 위아래 남은 공간을 재서 방향과 높이를 정함
  const openList = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (rect) {
      const below = window.innerHeight - rect.bottom - VIEWPORT_GAP
      const above = rect.top - VIEWPORT_GAP
      // 연속 추가는 위쪽 표 (방금 넣은 줄)를 가리지 않게, 아래 공간이 조금이라도 있으면 아래로
      const up = keepOpen
        ? below < KEEP_OPEN_MIN_HEIGHT && above > below
        : below < LIST_MAX_HEIGHT && above > below
      setPlacement({
        up,
        maxHeight: Math.max(Math.min(LIST_MAX_HEIGHT, up ? above : below), 120),
      })
    }
    setOpen(true)
  }

  const isAdded = (item: Item) => addedSkus.includes(item.sku)

  // 고르기: 이미 넣은 부품은 무시
  // - keepOpen: 검색어와 목록을 그대로 두고, 가리키는 곳을 다음 줄로 옮김 (이어서 Enter로 추가)
  // - 아니면 검색어를 비우고 목록을 닫음 (다시 입력하면 열림)
  const pick = (item: Item, index: number) => {
    if (isAdded(item)) return
    onPick(item)
    if (keepOpen) {
      setActiveIndex(Math.min(index + 1, items.length - 1))
      // 줄이 늘어 검색 칸이 내려가므로, 검색 칸을 화면 가운데로 옮겨 방금 넣은 줄이 보이게 하고
      // 펼칠 방향과 높이를 다시 잼 (아래로 펼쳐져 위쪽 표를 가리지 않음)
      requestAnimationFrame(() => {
        rootRef.current?.scrollIntoView({ block: 'center' })
        openList()
      })
      return
    }
    setKeyword('')
    setActiveIndex(0)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openList()
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      // 폼 제출로 이어지지 않게 막고, 가리키는 부품을 추가
      event.preventDefault()
      if (open && items[activeIndex]) pick(items[activeIndex], activeIndex)
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }
  return (
    <div ref={rootRef} className="relative">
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
        placeholder={placeholder}
        role="combobox"
        aria-label={placeholder}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && items[activeIndex] ? `${listId}-${activeIndex}` : undefined
        }
        autoComplete="off"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          style={{ maxHeight: placement.maxHeight }}
          // 화면 아래 고정 버튼 줄 (z-10)보다 위에 그림
          className={`absolute right-0 left-0 z-30 overflow-y-auto rounded-ctl border border-line bg-card py-1 shadow-lg ${placement.up ? 'bottom-full mb-1' : 'top-full mt-1'}`}
        >
          {items.length === 0 ? (
            <li className="px-3 py-2.5 text-body text-sub">
              {isPending ? '부품을 찾는 중입니다.' : '검색 결과가 없습니다.'}
            </li>
          ) : (
            items.map((item, index) => {
              const added = isAdded(item)
              return (
                <li
                  key={item.sku}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  aria-disabled={added || undefined}
                  // 입력창이 먼저 닫히지 않게 mousedown에서 기본 동작(포커스 이동)을 막음
                  onMouseDown={(event) => {
                    event.preventDefault()
                    pick(item, index)
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex items-center justify-between gap-3 px-3 py-2 ${added ? 'cursor-default' : 'cursor-pointer'} ${index === activeIndex && !added ? 'bg-hover' : ''}`}
                >
                  <span className="flex min-w-0 flex-col">
                    <span
                      className={`truncate text-body ${added ? 'text-sub' : 'text-text'}`}
                    >
                      {item.name}
                    </span>
                    <span className="text-caption text-sub">{item.sku}</span>
                  </span>
                  {added ? (
                    <span className="flex shrink-0 items-center gap-1 text-caption font-medium text-blueD">
                      <Icon name="check" size={13} />
                      추가됨
                    </span>
                  ) : (
                    <span className="shrink-0 text-caption text-sub tabular-nums">
                      {item.unit}, {formatNumber(item.unitPrice)}원
                    </span>
                  )}
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
