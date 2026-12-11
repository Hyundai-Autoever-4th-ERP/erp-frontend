import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Item } from '../model/types'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { useItems } from '../api/items'
import { formatNumber } from '@/shared/lib/format'
import { Input } from '@/shared/ui/input/Input'

type ItemPickerProps = {
  /** 부품 고르면 호출, 고른 뒤 검색 칸은 비워짐 */
  onPick: (item: Item) => void
  placeholder?: string
}

// 한 번에 보여 줄 검색 결과 수
const RESULT_SIZE = 8

/**
 * 부품 검색 상자: SKU나 부품명을 입력하면 아래에 활성 부품 목록이 펼쳐짐
 * - 위아래 화살표로 고르고 Enter로 추가, Esc로 닫기
 * - 마우스로 눌러도 추가
 */
export function ItemPicker({
  onPick,
  placeholder = 'SKU 또는 부품명으로 검색해 추가',
}: ItemPickerProps) {
  const listId = useId()
  const [keyword, setKeyword] = useState('')
  const [open, setOpen] = useState(false)
  // 키보드로 가리키고 있는 결과 순번
  const [activeIndex, setActiveIndex] = useState(0)

  // 입력 멈추고 0.3초 뒤에 조회, 비활성 부품은 빼고 찾음
  const q = useDebouncedValue(keyword.trim()) || undefined
  const { data, isPending } = useItems({
    q,
    active: true,
    page: 0,
    size: RESULT_SIZE,
  })
  const items = data?.content ?? []

  // 고르면 검색어를 비우고 목록을 닫음 (다시 입력하면 열림)
  const pick = (item: Item) => {
    onPick(item)
    setKeyword('')
    setActiveIndex(0)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      // 폼 제출로 이어지지 않게 막고, 가리키는 부품을 추가
      event.preventDefault()
      if (open && items[activeIndex]) pick(items[activeIndex])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }
  return (
    <div className="relative">
      <Input
        icon="search"
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value)
          setActiveIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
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
          className="absolute top-full right-0 left-0 z-10 mt-1 max-h-80 overflow-y-auto rounded-ctl border border-line bg-card py-1 shadow-lg"
        >
          {items.length === 0 ? (
            <li className="px-3 py-2.5 text-body text-sub">
              {isPending ? '부품을 찾는 중입니다.' : '검색 결과가 없습니다.'}
            </li>
          ) : (
            items.map((item, index) => (
              <li
                key={item.sku}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                // 입력창이 먼저 닫히지 않게 mousedown에서 기본 동작(포커스 이동)을 막음
                onMouseDown={(event) => {
                  event.preventDefault()
                  pick(item)
                }}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 ${index === activeIndex ? 'bg-hover' : ''}`}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-body text-text">
                    {item.name}
                  </span>
                  <span className="text-caption text-sub">{item.sku}</span>
                </span>
                <span className="shrink-0 text-caption text-sub tabular-nums">
                  {item.unit}, {formatNumber(item.unitPrice)}원
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
