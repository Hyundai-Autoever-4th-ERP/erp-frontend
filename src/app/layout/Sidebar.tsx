import { Link, NavLink } from 'react-router'
import { Icon } from '@/shared/ui/icon/Icon'
import { BrandSymbol } from '@/shared/ui/logo/BrandSymbol'
import { MENU } from './menu'

// 권한 표로 메뉴에 뜨는 항목 제어를 위한 import
import { useSessionStore } from '@/shared/session/sessionStore'
import { canAccess } from '@/app/access'

export function Sidebar() {
  // 권한
  const role = useSessionStore((state) => state.user?.role)

  // 권한 표(access.ts)로 메뉴 거르고 남은 메뉴 없는 그룹 숨기기
  const groups = MENU.map((group) => ({
    ...group,
    items: group.items.filter((item) => role && canAccess(role, item.to)),
  })).filter((group) => group.items.length > 0)

  return (
    <aside className="sticky top-0 flex h-screen w-sidebar shrink-0 flex-col overflow-y-auto border-r border-line bg-side px-3 py-4.5">
      {/* 로고를 누르면 홈(대시보드)으로 */}
      <Link
        to="/"
        aria-label="HYUNDAI PARTS 홈으로"
        className="flex items-center gap-2.5 rounded-ctl px-2 pt-0.5 pb-3.5"
      >
        <BrandSymbol className="size-7.5 shrink-0 text-brand" />
        {/* 로고 글자: 굵게, 글자 사이를 넓게 */}
        <span className="text-[15px] font-bold tracking-[0.12em] whitespace-nowrap text-brand">
          HYUNDAI PARTS
        </span>
      </Link>
      <nav className="flex flex-col gap-0.5">
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <p className="px-2.5 pt-3.5 pb-1.5 text-label text-sub">
              {group.label}
            </p>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-ctl px-2.5 py-2 ${
                    isActive
                      ? 'bg-tint text-body-strong text-blueD'
                      : 'text-body text-text hover:bg-hover'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      name={item.icon}
                      className={isActive ? undefined : 'text-sub'}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <p className="mt-auto px-2.5 pt-4 text-caption text-sub">© 2026 Cog</p>
    </aside>
  )
}
