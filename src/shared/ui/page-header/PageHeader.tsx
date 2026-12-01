import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  description?: ReactNode
  /** 제목 옆에 붙는 요소 (상태 배지 등) */
  badges?: ReactNode
  /** 오른쪽 버튼 영역 */
  actions?: ReactNode
}

/**
 * 화면 맨 위 머리말: 제목, 설명, 오른쪽 버튼
 * 버튼은 아래쪽 기준으로 정렬해 설명 줄과 높이를 맞춘다
 */
export function PageHeader({
  title,
  description,
  badges,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-title-page text-ink">{title}</h1>
          {badges}
        </div>
        {description && <p className="text-body text-sub">{description}</p>}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  )
}
