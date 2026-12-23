import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'

export type DropdownItem = {
  key: string
  label: string
  icon?: IconName
  /** 항목 아래 회색 설명 */
  description?: string
  /** danger: 빨간 글자 (로그아웃, 정지 등) */
  tone?: 'danger'
  disabled?: boolean
  onSelect: () => void
}

/** 메뉴를 여는 버튼에 그대로 펼쳐 넣는 값 */
export type TriggerProps = {
  onClick: () => void
  'aria-expanded': boolean
  'aria-haspopup': 'menu'
}

type DropdownMenuProps = {
  /** 메뉴를 여는 버튼을 그린다, 받은 props를 button에 {...props}로 넣는다 */
  trigger: (props: TriggerProps) => ReactNode
  /** 'divider'는 구분선 */
  items: (DropdownItem | 'divider')[]
  /** 항목 위 머리 (프로필 메뉴 이름, 역할 등) */
  header?: ReactNode
  /** 버튼 기준 펼치는 방향, end: 오른쪽 끝을 맞춘다 (화면 오른쪽 버튼) */
  align?: 'start' | 'end'
  /** px, 기본 220 */
  width?: number
}

const ITEM_SELECTOR = '[role="menuitem"]:not(:disabled)'
// 버튼과 메뉴 사이 간격, 화면 끝과 메뉴 사이 최소 여백 (px)
const GAP = 6
const VIEWPORT_GAP = 8

/**
 * 드롭다운 메뉴 - 버튼 누르면 아래로 펼쳐지는 항목 목록
 * - 바깥 누르거나 Esc, Tab 누르면 닫힘
 * - 열리면 첫 항목에 초점, 위아래 방향키로 항목 이동
 * - 메뉴는 body에 띄움: 표처럼 넘치는 부분을 자르는 칸 안에서도 잘리지 않게 (마지막 행의 점 세 개 메뉴)
 * - 버튼 아래 공간이 모자라고 위가 더 넓으면 위로 펼침, 화면을 스크롤하면 닫힘
 */
export function DropdownMenu({
  trigger,
  items,
  header,
  align = 'start',
  width = 220,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // 그리기 전에 버튼 위치를 재서 메뉴 자리를 정하고, 자리를 잡은 뒤 첫 항목에 초점
  useLayoutEffect(() => {
    const menu = menuRef.current
    const button = rootRef.current?.getBoundingClientRect()
    if (!open || !menu || !button) return
    const height = menu.offsetHeight
    const below = window.innerHeight - button.bottom - GAP - VIEWPORT_GAP
    const above = button.top - GAP - VIEWPORT_GAP
    const up = below < height && above > below
    menu.style.top = `${up ? button.top - GAP - height : button.bottom + GAP}px`
    menu.style.left = `${align === 'end' ? button.right - width : button.left}px`
    menu
      .querySelector<HTMLButtonElement>(ITEM_SELECTOR)
      ?.focus({ preventScroll: true })
  }, [open, align, width])

  useEffect(() => {
    if (!open) return
    // 메뉴와 버튼 바깥을 누르면 닫는다 (메뉴는 body에 있어 따로 확인)
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (
        !rootRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      )
        setOpen(false)
    }
    // 화면이나 표를 스크롤하거나 창 크기가 바뀌면 메뉴가 버튼에서 떨어지므로 닫는다
    const close = () => setOpen(false)
    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const focusTrigger = () => {
    rootRef.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      focusTrigger()
      return
    }
    // 메뉴가 body 끝에 있으니 버튼으로 초점을 돌려, Tab이 버튼 다음 칸으로 이어지게 함
    if (event.key === 'Tab') {
      setOpen(false)
      focusTrigger()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()

    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(ITEM_SELECTOR) ?? [],
    )
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    buttons[(current + step + buttons.length) % buttons.length]?.focus()
  }

  return (
    <div ref={rootRef} className="relative inline-flex">
      {trigger({
        onClick: () => setOpen((prev) => !prev),
        'aria-expanded': open,
        'aria-haspopup': 'menu',
      })}
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onKeyDown={handleKeyDown}
            style={{ width }}
            className="fixed z-30 flex flex-col gap-0.5 rounded-ctl border border-line bg-card p-1.5 shadow-lg"
          >
            {header && (
              <>
                {header}
                <Divider />
              </>
            )}
            {items.map((item, index) =>
              item === 'divider' ? (
                <Divider key={`divider-${index}`} />
              ) : (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false)
                    item.onSelect()
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-badge px-2.5 py-2.25 text-left outline-none enabled:hover:bg-hover focus-visible:bg-hover disabled:cursor-not-allowed ${item.disabled ? 'text-ter' : item.tone === 'danger' ? 'text-red-fg' : 'text-text'}`}
                >
                  {item.icon && (
                    <Icon
                      name={item.icon}
                      size={16}
                      className={`shrink-0 ${item.disabled || item.tone === 'danger' ? '' : 'text-sub'}`}
                    />
                  )}
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-body">{item.label}</span>
                    {item.description && (
                      <span className="text-caption break-keep text-ter">
                        {item.description}
                      </span>
                    )}
                  </span>
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}

function Divider() {
  return <div role="separator" className="my-1 h-px shrink-0 bg-line" />
}
