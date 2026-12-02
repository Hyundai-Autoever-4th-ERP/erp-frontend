// 숫자를 천 단위 쉼표로 (1234 -> 1, 234)
// 표, KPI, 금액에서 함께 쓴다
export function formatNumber(value: number) {
  return value.toLocaleString('ko-KR')
}
