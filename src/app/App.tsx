import { Icon } from '@/shared/ui/icon/Icon.tsx'
import { ICONS, type IconName } from '@/shared/ui/icon/icons.ts'

export default function App() {
  return (
    <div className="flex min-h-screen bg-page">
      <aside className="w-sidebar border-r border-line bg-side p-4 text-sub">
        사이드바
      </aside>
      <main className="flex-1 p-7">
        <h1 className="mb-4 text-page text-ink">현대파츠 ERP</h1>
        <div className="flex items-center gap-2">
          <button className="rounded-ctl bg-blue px-4 py-2 text-white">
            확정
          </button>
          <span className="inline-flex items-center rounded-badge bg-amber-bg px-2 py-1 text-amber-fg">
            승인 대기
          </span>
          <span className="inline-flex items-center rounded-badge bg-green-bg px-2 py-1 text-green-fg">
            입고 완료
          </span>
          <span className="inline-flex items-center rounded-badge bg-red-bg px-2 py-1 text-red-fg">
            거절됨
          </span>
        </div>
        <div className="mt-4 w-80 rounded-card bg-card p-5 shadow-sm">
          카드 (shadow-sm)
        </div>
        <p className="mt-6 font-kpi text-kpi text-ink">12,184</p>
        <p className="text-body text-text">본문 문장입니다. 1234567890</p>
        <p className="text-caption text-sub">보조 설명 · 도움말</p>
        <p className="text-number tabular-nums text-text">1,111,111</p>
        <p className="text-number tabular-nums text-text">8,888,888</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sub">
          {(Object.keys(ICONS) as IconName[]).map((name) => (
            <Icon key={name} name={name} />
          ))}
        </div>
      </main>
    </div>
  )
}
