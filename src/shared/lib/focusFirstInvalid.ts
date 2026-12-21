/**
 * 제출했는데 고칠 칸이 있으면 첫 오류 칸으로 이동 (폼 공용)
 * - 오류 표시 (aria-invalid)가 그려진 다음 프레임에 찾음
 * - root를 넘기면 그 안에서만 찾음 (모달의 form 등)
 */
export function focusFirstInvalid(root?: HTMLElement | null) {
  requestAnimationFrame(() => {
    const field = (root ?? document).querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    )
    if (!field) return
    field.focus({ preventScroll: true })
    field.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}
