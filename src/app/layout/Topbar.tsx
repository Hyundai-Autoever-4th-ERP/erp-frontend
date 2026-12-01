import { Icon } from '@/shared/ui/icon/Icon'

// 사용자 정보는 다음 이슈(세션)에서 실제 값으로 바꾼다.
export function Topbar() {
  return (
    <header className="flex h-topbar shrink-0 items-center justify-end border-b border-line px-7">
      <div className="flex items-center gap-2 py-1 pr-2.5 pl-1">
        <span className="flex size-7.5 items-center justify-center rounded-pill bg-tint text-label text-blueD">
          관
        </span>
        <div className="flex flex-col">
          <span className="text-body-strong text-ink">관리자 · ADMIN</span>
          <span className="text-caption text-sub">시스템 관리자</span>
        </div>
        <Icon name="chevDown" size={16} className="text-sub" />
      </div>
    </header>
  )
}
