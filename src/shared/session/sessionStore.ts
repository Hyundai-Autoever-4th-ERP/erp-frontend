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
  /** API 요청 헤더에 붙일 토큰 - (임시 계정 로그인은 토큰 X로 null) */
  accessToken: string | null
  /** 로그인 시간이 지나 자동으로 로그아웃됐는지 (로그인 화면 안내용) */
  expired: boolean
  login: (user: SessionUser, accessToken?: string) => void
  logout: () => void
  /** 토큰 만료 (401 응답) 시 호출 - 세션을 지우고 만료 안내를 켬 */
  expire: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    // 새로고침해도 유지
    (set) => ({
      // user, login, logout을 한 곳에 둠 / 어느 컴포넌트에서든 접근 가능
      user: null,
      accessToken: null,
      expired: false,
      login: (user, accessToken) =>
        set({ user, accessToken: accessToken ?? null, expired: false }),
      logout: () => set({ user: null, accessToken: null, expired: false }),
      expire: () => set({ user: null, accessToken: null, expired: true }),
    }),
    {
      name: 'erp-session', // 저장 시 쓰는 이름 (키)
      storage: createJSONStorage(() => sessionStorage), // 탭 닫으면 지워지는 저장 공간, localStorage는 브라우저 재시작해도 남음
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
      }),
    },
  ),
)
