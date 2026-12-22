import type { KeyboardEvent, ReactNode } from 'react'
import { Icon } from '../icon/Icon'

export type SortDirection = 'asc' | 'desc'
export type TableSort = { key: string; direction: SortDirection }

export type TableColumn<T> = {
  key: string
  header: ReactNode
  /**
   * px, 열의 기본 너비. 표가 이보다 넓으면 남는 폭을 너비 비율대로 모든 열이 나눠 가짐
   * - 비우면 남는 폭을 그 열이 혼자 다 받아 넓은 화면에서 한 열만 크게 벌어지므로 되도록 채움
   */
  width?: number
  /** 숫자 열은 right: 오른쪽 정렬과 같은 너비 숫자 (tabular-nums) */
  align?: 'left' | 'right'
  sortable?: boolean
  render: (row: T) => ReactNode
  /** 합계 줄에 보여줄 값, 한 열이라도 있으면 합계 줄을 그린다 */
  footer?: ReactNode
  /** xl: 1280px보다 좁은 화면에서는 이 열을 숨김 (덜 중요한 열, 상태와 메뉴가 밀려나지 않게) */
  hideBelow?: 'xl'
}

// 좁은 화면에서 숨기는 열 (칸과 열 너비 모두)
const hideCell = (column: { hideBelow?: 'xl' }) =>
  column.hideBelow === 'xl' ? 'hidden xl:table-cell' : ''
const hideCol = (column: { hideBelow?: 'xl' }) =>
  column.hideBelow === 'xl' ? 'hidden xl:table-column' : undefined

/** 행 강조: 선택(상세 패널이 열린 행), 경고(주의가 필요한 행), 흐림(비활성) */
export type RowTone = 'selected' | 'warn' | 'dim'

type TableProps<T> = {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  sort?: TableSort
  onSortChange?: (sort: TableSort) => void
  /** 있으면 내림차순 열을 한 번 더 누를 때 정렬을 해제함 (오름, 내림, 해제 순) */
  onSortClear?: () => void
  onRowClick?: (row: T) => void
  /** 키보드 위아래로 옆 행에 초점을 옮기며 onRowClick도 부름 (상세 패널이 옆에 열리는 표) */
  arrowSelect?: boolean
  rowTone?: (row: T) => RowTone | undefined
  /** 첫 조회 중: 머리줄은 그대로 두고 행 자리에 회색 막대를 보여 준다 (ST-01) */
  loading?: boolean
  /** 행이 하나도 없을 때 표 안에 보여 줄 내용 */
  empty?: ReactNode
}

const ROW_TONE_CLASS: Record<RowTone, string> = {
  selected: 'bg-tint',
  warn: 'bg-rowWarn',
  dim: 'text-ter',
}

// 셀 여백: 열 사이 20px(양쪽 10px씩), 표 양 끝 16px
// (QA: 12px일 때 오른쪽 정렬 숫자와 다음 열 글자, 배지가 붙어 보여 넓힘)
const CELL = 'px-2.5 first:pl-4 last:pr-4'
// 열 너비(width)는 예전 여백(양쪽 6px) 기준으로 정해 둔 값이라, 넓어진 여백만큼 더해 글자 자리를 그대로 둠
const WIDTH_EXTRA = 8

/**
 * 목록 표
 * - 열 정의 (columns)를 배열로 받고, 셀에 무엇을 그릴지는 render 함수로 화면이 정한다
 * - 정렬과 페이지 나누기는 백엔드가 함, 표는 정렬 상태를 보여주고 바뀐 값을 알리기만 함
 * - <T>: rows 타입이 render(row)로 이어져, 없는 필드 쓰면 타입 오류 발생
 */
export function Table<T>({
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  onSortClear,
  onRowClick,
  arrowSelect = false,
  rowTone,
  loading = false,
  empty = '조회된 항목이 없습니다.',
}: TableProps<T>) {
  const hasFooter = columns.some((column) => column.footer !== undefined)

  // 같은 열을 다시 누르면 방향을 바꾸고, 다른 열을 누르면 오름차순부터
  const handleSort = (key: string) => {
    if (onSortClear && sort?.key === key && sort.direction === 'desc') {
      onSortClear()
      return
    }
    const direction =
      sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc'
    onSortChange?.({ key, direction })
  }

  // 마우스뿐 아니라 키보드(Tab으로 이동, Enter)로도 행을 열 수 있게 한다
  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    row: T,
    index: number,
  ) => {
    if (event.key === 'Enter') onRowClick?.(row)
    if (!arrowSelect) return
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    // 위아래 행으로 초점과 선택을 함께 옮김 (끝에서는 멈춤), 화면 스크롤은 막음
    event.preventDefault()
    const nextIndex = index + (event.key === 'ArrowDown' ? 1 : -1)
    const next = rows[nextIndex]
    if (next === undefined) return
    const sibling =
      event.key === 'ArrowDown'
        ? event.currentTarget.nextElementSibling
        : event.currentTarget.previousElementSibling
    if (sibling instanceof HTMLElement) sibling.focus()
    onRowClick?.(next)
  }

  return (
    <div className="overflow-x-auto rounded-table border border-line bg-card">
      <table
        className="w-full border-collapse"
        aria-busy={loading || undefined}
      >
        <colgroup>
          {columns.map((column) => (
            <col
              key={column.key}
              className={hideCol(column)}
              style={
                column.width ? { width: column.width + WIDTH_EXTRA } : undefined
              }
            />
          ))}
        </colgroup>

        <thead>
          <tr className="border-b border-line bg-fog">
            {columns.map((column) => {
              const active = sort?.key === column.key
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    active
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  className={`${CELL} py-2.25 text-label whitespace-nowrap ${column.align === 'right' ? 'text-right' : 'text-left'} ${active ? 'text-blueD' : 'text-sub'} ${hideCell(column)}`}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(column.key)}
                      className="inline-flex items-center gap-1"
                    >
                      {column.header}
                      <Icon
                        name={
                          active
                            ? sort.direction === 'asc'
                              ? 'sortAsc'
                              : 'sortDesc'
                            : 'sort'
                        }
                        size={active ? 10 : 13}
                        className={active ? '' : 'text-ter'}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>

        <tbody>
          {loading && <SkeletonRows columns={columns} />}
          {!loading && rows.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-body text-ter"
              >
                {empty}
              </td>
            </tr>
          )}
          {!loading &&
            rows.map((row, index) => {
              const tone = rowTone?.(row)
              return (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => handleRowKeyDown(event, row, index)
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={`border-b border-line last:border-b-0 ${tone ? ROW_TONE_CLASS[tone] : ''} ${onRowClick ? 'cursor-pointer' : ''} ${onRowClick && tone !== 'selected' ? 'hover:bg-hover' : ''}`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`${CELL} py-2.25 text-body ${tone === 'dim' ? '' : 'text-text'} ${column.align === 'right' ? 'text-right tabular-nums' : ''} ${hideCell(column)}`}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
        </tbody>

        {hasFooter && !loading && rows.length > 0 && (
          <tfoot>
            <tr className="border-t border-line bg-soft">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`${CELL} py-2 text-body-strong text-ink ${column.align === 'right' ? 'text-right tabular-nums' : ''} ${hideCell(column)}`}
                >
                  {column.footer}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

const SKELETON_ROW_COUNT = 8

// 로딩 중 행 자리. 막대 길이를 조금씩 달리해 실제 글자처럼 보이게 한다 (Figma skeleton)
function SkeletonRows<T>({ columns }: { columns: TableColumn<T>[] }) {
  return Array.from({ length: SKELETON_ROW_COUNT }, (_, rowIndex) => (
    <tr key={rowIndex} className="border-b border-line last:border-b-0">
      {columns.map((column, columnIndex) => (
        <td key={column.key} className={`${CELL} py-3.25 ${hideCell(column)}`}>
          <div
            className={`h-3 animate-pulse rounded-sm bg-fog ${column.align === 'right' ? 'ml-auto' : ''}`}
            style={{
              width: `${50 + ((rowIndex * 7 + columnIndex * 3) % 5) * 10}%`,
            }}
          />
        </td>
      ))}
    </tr>
  ))
}
