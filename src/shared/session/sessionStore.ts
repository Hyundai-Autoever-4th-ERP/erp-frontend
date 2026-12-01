import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Role } from './roles'

export type SessionUser = {
  employeeNo: string
  name: string
  role: Role
  branchId: number | null
  branchName: string | null

  // 본사 사람과 ADMIN은 소속 지점이 없으므로 branchId, branchName null 가능
}

type SessionState = {
  user: SessionUser | null
  login: (user: SessionUser) => void
  logout: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    // 새로고침해도 유지
    (set) => ({
      // user, login, logout을 한 곳에 둠 / 어느 컴포넌트에서든 접근 가능
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    {
      name: 'erp-session', // 저장 시 쓰는 이름 (키)
      storage: createJSONStorage(() => sessionStorage), // 탭 닫으면 지워지는 저장 공간, localStorage는 브라우저 재시작해도 남음
    },
  ),
)
