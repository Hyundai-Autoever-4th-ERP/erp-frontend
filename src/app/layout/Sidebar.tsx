import { NavLink } from 'react-router'
import { Icon } from '@/shared/ui/icon/Icon'
import { MENU } from './menu'

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-sidebar shrink-0 flex-col overflow-y-auto border-r border-line bg-side px-3 py-4.5">
      <div className="flex items-center gap-2.5 px-2 pt-0.5 pb-3.5">
        <span className="flex size-7.5 items-center justify-center rounded-ctl bg-ink font-kpi text-[15px] text-white">
          P
        </span>
        <span className="font-kpi text-[17px] text-ink">PARTS ERP</span>
      </div>
      <nav className="flex flex-col gap-0.5">
        {MENU.map((group) => (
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
    </aside>
  )
}
