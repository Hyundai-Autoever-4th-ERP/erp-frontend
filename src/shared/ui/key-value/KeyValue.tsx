import type { ReactNode } from 'react'

export type KeyValueItem = {
  label: string
  /** 글자, 배지, 링크 등 무엇이든 (표의 셀 부품 그대로 사용 가능) */
  value: ReactNode
}

type KeyValueProps = {
  items: KeyValueItem[]
  /** 항목명 칸 너비 px, 기본 96 가장 긴 항목명에 맞춰 화면에서 정함 */
  labelWidth?: number
}

/**
 * 항목 값 목록: 왼쪽 회색 항목명, 오른쪽 값
 * - dl, dt, dd: '이름과 값' 목록을 뜻하는 HTML 태그, 화면 낭독기가 짝으로 읽음
 * - 값이 여러 줄이 되어도 항목명은 첫 줄 글자 높이에 맞춤 (items-baseline)
 */
export function KeyValue({ items, labelWidth = 96 }: KeyValueProps) {
  return (
    <dl className="flex flex-col gap-2.5">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-3">
          <dt
            style={{ width: labelWidth }}
            className="shrink-0 text-caption text-sub"
          >
            {item.label}
          </dt>
          <dd className="min-w-0 flex-1 text-body break-keep text-text">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
