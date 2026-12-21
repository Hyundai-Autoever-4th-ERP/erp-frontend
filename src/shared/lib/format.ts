// 숫자를 천 단위 쉼표로 (1234 -> 1, 234)
// 표, KPI, 금액에서 함께 쓴다
export function formatNumber(value: number) {
  return value.toLocaleString('ko-KR')
}

/**
 * 단위별 수량 합계 (단위가 다른 수량은 더할 수 없어서 따로 셈)
 * - 예: 2 EA, 1 SET, 3 EA -> [5 EA, 1 SET] (처음 나온 단위 순서)
 * - 단위를 모르면 unit이 '' (숫자만 표시)
 */
export function sumQuantityByUnit(lines: { unit: string; quantity: number }[]) {
  const totals = new Map<string, number>()
  for (const line of lines) {
    totals.set(line.unit, (totals.get(line.unit) ?? 0) + line.quantity)
  }
  return [...totals].map(([unit, quantity]) => ({ unit, quantity }))
}

/** 단위별 합계를 한 줄 글자로 (예: 5 EA, 1 SET) */
export function formatQuantityByUnit(
  lines: { unit: string; quantity: number }[],
) {
  return sumQuantityByUnit(lines)
    .map(({ unit, quantity }) =>
      unit ? `${formatNumber(quantity)} ${unit}` : formatNumber(quantity),
    )
    .join(', ')
}

/**
 * 전화번호를 입력하는 대로 하이픈 넣어 정리 (숫자가 아닌 글자는 버림)
 * - 서울 02: 02-123-4567, 02-1234-5678
 * - 지역번호, 휴대폰: 031-888-1234, 010-1234-5678
 * - 대표번호 15xx 등: 1588-1234
 */
export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (/^1[5-9]/.test(digits)) {
    const d = digits.slice(0, 8)
    return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d
  }
  const head = digits.startsWith('02') ? 2 : 3
  const d = digits.slice(0, head + 8)
  if (d.length <= head) return d
  const rest = d.slice(head)
  // 가운데 자리: 뒤가 8자리면 4자리 (010-1234-5678), 아니면 3자리
  const mid = rest.length === 8 ? 4 : 3
  if (rest.length <= mid) return `${d.slice(0, head)}-${rest}`
  return `${d.slice(0, head)}-${rest.slice(0, mid)}-${rest.slice(mid)}`
}
