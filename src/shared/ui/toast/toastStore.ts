import { create } from 'zustand'

export type ToastTone = 'success' | 'danger' | 'info'

type ToastItem = { id: number; tone: ToastTone; message: string }

type ToastState = {
  items: ToastItem[]
  show: (tone: ToastTone, message: string) => void
  dismiss: (id: number) => void
}

// 알림이 떠 있는 시간
const DURATION_MS = 4000

let nextId = 1

export const useToastStore = create<ToastState>()((set, get) => ({
  items: [],
  show: (tone, message) => {
    const id = nextId++
    set((state) => ({ items: [...state.items, { id, tone, message }] }))
    setTimeout(() => get().dismiss(id), DURATION_MS)
  },
  dismiss: (id) =>
    set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
}))

/**
 * 어디서든 부르는 짧은 이름
 * - 컴포넌트 밖에서도 부를 수 있게 hook 대신 getState()를 쓴다
 */
export const toast = {
  success: (message: string) =>
    useToastStore.getState().show('success', message),
  danger: (message: string) => useToastStore.getState().show('danger', message),
  info: (message: string) => useToastStore.getState().show('info', message),
}
