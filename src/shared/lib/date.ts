// 날짜 계산 도우미 - 서버와 주고받는 날짜는 yyyy-MM-dd 문자열 (한국 시간)

const DAY_MS = 24 * 60 * 60 * 1000

/** Date를 내 컴퓨터 시간 기준 yyyy-MM-dd로 (toISOString은 UTC라 새벽에 하루 밀림) */
export function toDateString(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** 오늘 (yyyy-MM-dd) */
export function today() {
  return toDateString(new Date())
}

/** 최근 몇 달 기간 (오늘 포함, 예: 12-10 기준 1개월은 11-11 ~ 12-10) */
export function recentMonths(months: number) {
  const from = new Date()
  from.setMonth(from.getMonth() - months)
  from.setDate(from.getDate() + 1)
  return { from: toDateString(from), to: today() }
}

/** 날짜 (yyyy-MM-dd)에 며칠을 더함, 빼려면 음수 (예: addDays('2026-12-17', -30)) */
export function addDays(value: string, days: number) {
  const [year, month, day] = value.split('-').map(Number)
  return toDateString(new Date(year, month - 1, day + days))
}

/** yyyy-MM-dd 형식의 실제 있는 날짜인지 (2026-02-30 같은 값은 거름) */
export function isDateString(value: string | undefined): value is string {
  return (
    value !== undefined &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    addDays(value, 0) === value
  )
}

/** 두 날짜 (yyyy-MM-dd) 사이 일수, to가 더 늦으면 양수 */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
}

/** 날짜나 일시 문자열에서 월-일만 (2026-11-18T09:30:00 -> 11-18) */
export function toMonthDay(value: string) {
  return value.slice(5, 10)
}

/** 일시 문자열을 분까지 (2026-11-25T09:12:30.123 -> 2026-11-25 09:12) */
export function toDateTime(value: string) {
  return value.slice(0, 16).replace('T', ' ')
}
