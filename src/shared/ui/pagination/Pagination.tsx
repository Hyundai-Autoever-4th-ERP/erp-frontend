import { formatNumber } from '@/shared/lib/format'
import { Icon } from '../icon/Icon'

type PaginationProps = {
  /** 현재 쪽 (1부터 시작) */
  page: number
  pageSize: number
  /** 전체 건수 */
  total: number
  onPageChange: (page: number) => void
  /** 없으면 쪽당 개수 선택을 숨긴다 */
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  /** 처음 불러오는 중: 건수를 아직 모르니 "총 0건"을 잠깐 보이지 않게 아예 그리지 않음 */
  loading?: boolean
}

const NAV_BUTTON =
  'flex size-8 items-center justify-center rounded-badge border border-line bg-card text-sub enabled:hover:bg-fog disabled:text-line'

/** 페이지네이션: 왼쪽 건수와 쪽당 개수, 오른쪽 쪽 번호
 * - 쪽 번호는 1부터 (백엔드 spring의 0부터 시작하는 page로 바꾸는 일은 API 호출에서 함)
 * - 쪽이 많으면 처음, 끝, 현재 주변만 보여주고, 나머지는 ...으로 줄이기 (최대 7칸)
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [20, 50, 100],
  loading = false,
}: PaginationProps) {
  if (loading) return null
  const pageCount = Math.max(1, Math.ceil(total / pageSize))

  return (
    <nav
      aria-label="페이지 이동"
      className="flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="text-caption text-sub tabular-nums">
          총 {formatNumber(total)}건, {page} / {formatNumber(pageCount)}페이지
        </span>
        {onPageSizeChange && (
          <label className="relative">
            <span className="sr-only">쪽당 개수</span>
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="appearance-none rounded-badge border border-line bg-card py-1.25 pr-7 pl-2.5 text-caption text-text"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}개씩
                </option>
              ))}
            </select>
            <Icon
              name="chevDown"
              size={14}
              className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-sub"
            />
          </label>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="이전 쪽"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={NAV_BUTTON}
        >
          <Icon name="chevLeft" size={15} strokeWidth={2} />
        </button>

        {getPageItems(page, pageCount).map((item, index) =>
          item === 'gap' ? (
            <span
              key={`gap-${index}`}
              className="flex size-8 items-center justify-center text-caption text-ter"
            >
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? 'page' : undefined}
              onClick={() => onPageChange(item)}
              className={`flex size-8 items-center justify-center rounded-badge border text-caption tabular-nums ${item === page ? 'border-tintLine bg-tint font-medium text-blueD' : 'border-transparent text-sub hover:bg-fog'}`}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          aria-label="다음 쪽"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          className={NAV_BUTTON}
        >
          <Icon name="chevRight" size={15} strokeWidth={2} />
        </button>
      </div>
    </nav>
  )
}

/**
 * 보여줄 쪽 번호 목록, 'gap'은 ... 자리
 */
function getPageItems(page: number, pageCount: number): (number | 'gap')[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }
  if (page <= 4) return [1, 2, 3, 4, 5, 'gap', pageCount]
  if (page >= pageCount - 3) {
    return [
      1,
      'gap',
      ...Array.from({ length: 5 }, (_, index) => pageCount - 4 + index),
    ]
  }
  return [1, 'gap', page - 1, page, page + 1, 'gap', pageCount]
}
