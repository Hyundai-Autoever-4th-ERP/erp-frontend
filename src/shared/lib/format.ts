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
