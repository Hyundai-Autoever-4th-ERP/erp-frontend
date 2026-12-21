import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button/Button'
import { Icon } from '@/shared/ui/icon/Icon'
import { toast } from '@/shared/ui/toast/toastStore'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from '../api/notifications'
import {
  notificationIcon,
  notificationPath,
  notificationTime,
} from '../model/notification'
import type { Notification } from '../model/types'

// 배지에 보이는 최대 숫자
const BADGE_MAX = 99

/**
 * 상단바 알림: 종 아이콘과 안 읽은 개수, 누르면 최근 알림 패널
 * - 알림을 누르면 읽음 처리하고 해당 화면으로 이동
 * - 바깥을 누르거나 Esc를 누르면 닫힘
 */
export function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const { data: unread = 0, isError: countError } = useUnreadNotificationCount()
  const list = useNotifications({ enabled: open })
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()

  useEffect(() => {
    if (!open) return
    // 패널과 종 바깥을 누르면 닫는다
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const select = (notification: Notification) => {
    if (!notification.readAt) markRead.mutate(notification.id)
    const path = notificationPath(notification)
    if (!path) return
    setOpen(false)
    navigate(path)
  }

  const readAll = () => {
    markAllRead.mutate(undefined, {
      onSuccess: ({ total, failed }) => {
        if (failed > 0) {
          toast.danger(
            `${total}건 중 ${failed}건을 읽음 처리하지 못했습니다. 다시 시도하세요.`,
          )
        }
      },
      onError: () =>
        toast.danger('알림을 읽음 처리하지 못했습니다. 다시 시도하세요.'),
    })
  }

  const showBadge = !countError && unread > 0
  const notifications = list.data?.content ?? []

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={showBadge ? `알림, 안 읽은 알림 ${unread}건` : '알림'}
        // 프로필 버튼처럼 테두리 없이, 높이를 맞추고 마우스를 올리면 회색 바탕
        className={`relative flex size-9.5 items-center justify-center rounded-ctl text-sub hover:bg-fog hover:text-ink ${open ? 'bg-fog text-ink' : ''}`}
      >
        <Icon name="bell" size={19} />
        {showBadge && (
          <span className="absolute top-0.5 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-pill bg-red-fg px-1 text-[11px] leading-none font-medium text-white tabular-nums ring-2 ring-card">
            {unread > BADGE_MAX ? `${BADGE_MAX}+` : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="알림"
          className="absolute top-full right-0 z-20 mt-1.5 flex w-95 flex-col rounded-ctl border border-line bg-card p-1.5 shadow-lg"
        >
          <div className="flex items-center justify-between px-2.5 py-2">
            <span className="text-body-strong text-ink">
              알림{showBadge ? ` ${unread}` : ''}
            </span>
            <Button
              variant="link"
              onClick={readAll}
              disabled={!showBadge || markAllRead.isPending}
            >
              {markAllRead.isPending ? '처리 중' : '모두 읽음'}
            </Button>
          </div>
          <div className="border-t border-line" />

          {list.isError ? (
            <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
              <p className="text-body text-sub">알림을 불러오지 못했습니다.</p>
              <Button size="sm" onClick={() => void list.refetch()}>
                다시 시도
              </Button>
            </div>
          ) : list.isPending ? (
            <p className="px-3 py-6 text-center text-body text-sub">
              불러오는 중입니다.
            </p>
          ) : notifications.length === 0 ? (
            <p className="px-3 py-6 text-center text-body text-sub">
              새 알림이 없습니다.
            </p>
          ) : (
            <ul className="flex max-h-105 flex-col gap-0.5 overflow-y-auto pt-1">
              {notifications.map((notification) => {
                const unreadItem = !notification.readAt
                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => select(notification)}
                      className={`flex w-full items-start gap-2.5 rounded-badge px-2.5 py-2 text-left hover:bg-hover ${unreadItem ? 'bg-tint' : ''}`}
                    >
                      <Icon
                        name={notificationIcon(notification)}
                        size={16}
                        className={`mt-0.5 shrink-0 ${unreadItem ? 'text-blueD' : 'text-sub'}`}
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span
                          className={`text-body break-keep ${unreadItem ? 'font-medium text-ink' : 'text-text'}`}
                        >
                          {notification.summary}
                        </span>
                        {notification.body && (
                          <span className="text-caption break-keep text-sub">
                            {notification.body}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-caption text-ter">
                        {notificationTime(notification.createdAt)}
                        {unreadItem && (
                          <span
                            className="size-1.5 rounded-full bg-blue"
                            aria-label="안 읽음"
                          />
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
