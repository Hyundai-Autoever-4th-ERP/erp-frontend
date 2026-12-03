import { Icon } from '../icon/Icon'
import type { IconName } from '../icon/icons'
import { useToastStore, type ToastTone } from './toastStore'

const TONE_STYLE: Record<ToastTone, { icon: IconName; color: string }> = {
  success: { icon: 'checkCircle', color: 'text-toastOk' },
  danger: { icon: 'alert', color: 'text-toastErr' },
  info: { icon: 'info', color: 'text-barLight' },
}

/**
 * 알림 메시지 자리: 오른쪽 아래에 쌓이고 4초 뒤 사라짐
 * - 앱에 하나만 둠, 띄우는 쪽은 toast.success(...)만 부름
 * - aria-live: 새 알림 생기면 화면 낭독기가 읽어준다
 */
export function Toaster() {
  const items = useToastStore((state) => state.items)
  const dismiss = useToastStore((state) => state.dismiss)

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-7 bottom-7 z-50 flex flex-col items-end gap-2"
    >
      {items.map((item) => {
        const style = TONE_STYLE[item.tone]
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex w-100 max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-ctl bg-ink px-3.5 py-3 shadow-lg"
          >
            <Icon
              name={style.icon}
              size={18}
              className={`shrink-0 ${style.color}`}
            />
            <p className="flex-1 text-body break-keep text-white">
              {item.message}
            </p>
            <button
              type="button"
              aria-label="알림 닫기"
              onClick={() => dismiss(item.id)}
              className="shrink-0 text-ter hover:text-white"
            >
              <Icon name="x" size={14} strokeWidth={2} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
