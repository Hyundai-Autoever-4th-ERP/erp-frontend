import { Fragment } from 'react'
import { Link } from 'react-router'
import { Icon } from '../icon/Icon'

type BreadcrumbItem = {
  label: string
  /** 넘기면 눌러서 그 화면으로 이동, 마지막(지금 화면)은 비워 둠 */
  to?: string
}

type BreadcrumbProps = {
  items: BreadcrumbItem[]
}

/**
 * 경로 표시: 제목 위 "마이페이지/비밀번호 변경"처럼 보여 줌
 * - 앞쪽 항목은 눌러서 돌아갈 수 있고 마지막 항목이 현재 화면임
 */
export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="경로" className="flex items-center gap-1.5 text-caption">
      <Icon name="chevLeft" size={15} strokeWidth={2} className="text-sub" />
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 && <span className="text-ter">/</span>}
          {item.to ? (
            <Link to={item.to} className="text-sub hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-medium text-text">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  )
}
