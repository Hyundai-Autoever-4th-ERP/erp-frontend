import { useNavigate } from 'react-router'
import { useMovementCounts } from '@/features/inventory/api/movements'
import type { MovementType } from '@/features/inventory/model/types'
import { addDays, toMonthDay, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { Notice } from '@/shared/ui/notice/Notice'

// 막대 종류 (입고 초록, 출고 파랑, 조정 회색)
const SERIES: { type: MovementType; label: string; color: string }[] = [
  { type: 'INBOUND', label: '입고', color: 'bg-chart-in' },
  { type: 'OUTBOUND', label: '출고', color: 'bg-chart-out' },
  { type: 'ADJUST', label: '조정', color: 'bg-chart-adj' },
]
const TYPES = SERIES.map((series) => series.type)
const DAYS = 7

/**
 * 최근 7일 입고, 출고, 조정 건수 (안내북 DA-01 차트 영역, 선택)
 * - 재고 이력의 처리 일시 기준, 막대를 누르면 그날 그 유형의 재고 이력
 * - 이력 API에 초기 재고 등록만 빼는 조건이 없어서 조정에는 초기 등록도 들어감 (KPI의 최근 7일 조정은 제외)
 * - 라이브러리 없이 막대만 직접 그림
 */
export function ActivityChart({ className = '' }: { className?: string }) {
  const navigate = useNavigate()
  // 오늘 포함 7일 (오래된 날부터)
  const dates = Array.from({ length: DAYS }, (_, index) =>
    addDays(today(), index - (DAYS - 1)),
  )
  const { counts, isPending, isError, refetch } = useMovementCounts(
    dates,
    TYPES,
  )

  const totals = SERIES.map((series) =>
    dates.reduce((sum, date) => sum + (counts[date]?.[series.type] ?? 0), 0),
  )
  const total = totals.reduce((sum, value) => sum + value, 0)
  const max = Math.max(
    1,
    ...dates.flatMap((date) => TYPES.map((type) => counts[date]?.[type] ?? 0)),
  )

  return (
    <Card
      title="최근 7일 활동"
      className={className}
      right="재고 이력 건수, 조정에는 초기 재고 등록 포함"
    >
      {isError ? (
        <Notice
          tone="danger"
          action={
            <Button size="sm" onClick={() => void refetch()}>
              다시 시도
            </Button>
          }
        >
          재고 이력 건수를 불러오지 못했습니다.
        </Notice>
      ) : isPending ? (
        <p className="py-16 text-center text-body text-sub">
          불러오는 중입니다.
        </p>
      ) : total === 0 ? (
        <p className="py-16 text-center text-body text-sub">
          최근 7일 동안 입고, 출고, 조정 이력이 없습니다.
        </p>
      ) : (
        <>
          <div className="flex items-baseline gap-1">
            <span className="font-kpi text-kpi text-ink tabular-nums">
              {formatNumber(total)}
            </span>
            <span className="text-caption text-sub">건</span>
          </div>
          <div className="flex h-40 items-end gap-2 border-b border-line">
            {dates.map((date) => (
              <div
                key={date}
                className="flex h-full flex-1 items-end justify-center gap-0.5"
              >
                {SERIES.map((series) => {
                  const value = counts[date]?.[series.type] ?? 0
                  return (
                    <button
                      key={series.type}
                      type="button"
                      title={`${toMonthDay(date)} ${series.label} ${formatNumber(value)}건`}
                      aria-label={`${toMonthDay(date)} ${series.label} ${formatNumber(value)}건`}
                      onClick={() =>
                        navigate(
                          `/inventory/history?types=${series.type}&from=${date}&to=${date}`,
                        )
                      }
                      className={`w-2.5 rounded-t-sm ${series.color} hover:opacity-80`}
                      style={{ height: `${(value / max) * 100}%` }}
                    />
                  )
                })}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            {dates.map((date) => (
              <span
                key={date}
                className="flex-1 text-center text-caption text-ter"
              >
                {toMonthDay(date)}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SERIES.map((series, index) => (
              <div
                key={series.type}
                className="flex flex-col gap-0.5 rounded-ctl bg-soft px-3 py-2"
              >
                <span className="flex items-center gap-1.5 text-caption text-sub">
                  <span className={`size-2 rounded-full ${series.color}`} />
                  {series.label}
                </span>
                <span className="text-body-strong text-ink tabular-nums">
                  {formatNumber(totals[index])}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}
