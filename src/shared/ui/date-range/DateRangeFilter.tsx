import { Input } from '../input/Input'

type DateRangeFilterProps = {
  from: string
  to: string
  /** 시작일이 종료일보다 늦으면 두 칸을 빨갛게 */
  reversed: boolean
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
}

/** 기간 입력 두 칸 (필터 바 오른쪽 자리에 놓음) */
export function DateRangeFilter({
  from,
  to,
  reversed,
  onFromChange,
  onToChange,
}: DateRangeFilterProps) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-40">
        <Input
          type="date"
          aria-label="시작일"
          value={from}
          max={to}
          invalid={reversed}
          onChange={(event) => onFromChange(event.target.value)}
        />
      </div>
      <span className="text-sub">~</span>
      <div className="w-40">
        <Input
          type="date"
          aria-label="종료일"
          value={to}
          min={from}
          invalid={reversed}
          onChange={(event) => onToChange(event.target.value)}
        />
      </div>
    </div>
  )
}

/** 기간 입력 아래 한 줄 안내 (시작일이 늦음, 최대 일수로 맞춤) */
export function DateRangeMessage({
  reversed,
  notice,
}: {
  reversed: boolean
  notice?: string
}) {
  if (reversed) {
    return (
      <p className="-mt-2 self-end text-caption text-red-fg">
        시작일이 종료일보다 늦습니다. 기간을 다시 고르세요.
      </p>
    )
  }
  if (!notice) return null
  return <p className="-mt-2 self-end text-caption text-amber-fg">{notice}</p>
}
