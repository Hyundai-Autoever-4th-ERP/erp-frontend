import { createContext, useContext } from 'react'

type FieldContextValue = {
  /** 라벨의 htmlFor와 입력창의 id를 잇는 값 */
  id: string
  /** 안내 문구 묶음의 id, 문구가 없으면 undefined */
  describedBy?: string
  invalid: boolean
  required: boolean
}

export const FieldContext = createContext<FieldContextValue | null>(null)

/** FormField 안에 있는 입력 부품이 라벨과 안내 문구 정보를 받아 감, 밖에 있으면 null */
export function useField() {
  return useContext(FieldContext)
}
