/**
 * 입력 상자의 테두리, 바탕 (Input, NumberInput, Select, Textarea가 함께 사용)
 * - 비활성은 회색 바탕, 오류는 빨간 테두리, 커서 들어가면 파란 테두리
 * - focus-within: 상자 자신이나 안쪽 요소에 커서가 있을 때
 */
export function fieldBoxClass({
  disabled, // 비활성화 상태인가?
  invalid, // 입력 오류 상태인가?
}: {
  disabled?: boolean
  invalid?: boolean
}) {
  // 상태별 스타일 고르기
  const tone = disabled
    ? 'border-line bg-fog' // 비활성
    : invalid // 오류
      ? 'border-red-fg bg-card'
      : 'border-line bg-card focus-within:border-blue' // 그 외
  // focus-within :  상자 자신 또는 안쪽 요소 하나라도 포커스 받으면 적용
  return `rounded-ctl border ${tone}` // 최종 문자열 생성
}

// 입력 계열 컴포넌트 (Input, NumberInput, Select, Textarea)가
// 같은 테두리와 바탕 스타일 공유하도록 상태에 맞는 Tailwind 클래스 문자열 생성해주는 함수
