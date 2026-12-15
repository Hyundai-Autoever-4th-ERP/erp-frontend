// 새 비밀번호 규칙 - erp-auth PasswordChangeRequest와 같음 (8~20자, 영문, 숫자, 특수문자 모두 포함)
export const PASSWORD_RULES = [
  {
    label: '8자 이상 20자 이하',
    test: (value: string) => value.length >= 8 && value.length <= 20,
  },
  { label: '영문 포함', test: (value: string) => /[A-Za-z]/.test(value) },
  { label: '숫자 포함', test: (value: string) => /\d/.test(value) },
  {
    label: '특수문자(!@#$%^&*) 포함',
    test: (value: string) => /[!@#$%^&*]/.test(value),
  },
]

/** 새 비밀번호가 규칙을 모두 만족하였는지 */
export function meetsPasswordRules(value: string) {
  return PASSWORD_RULES.every((rule) => rule.test(value))
}
