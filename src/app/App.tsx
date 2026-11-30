export default function App() {
  return (
    <div className="flex min-h-screen bg-page">
      <aside className="w-sidebar border-r border-line bg-side p-4 text-sub">
        사이드바
      </aside>
      <main className="flex-1 p-7">
        <h1 className="mb-4 text-2xl font-medium text-ink">현대파츠 ERP</h1>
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
      </main>
    </div>
  )
}
