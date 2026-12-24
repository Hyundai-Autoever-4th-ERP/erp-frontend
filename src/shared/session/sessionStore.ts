import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Role } from './roles'

/** HQ: 본사 (ADMIN 포함), BRANCH: 지점 */
export type TenancyType = 'HQ' | 'BRANCH'

export type SessionUser = {
  employeeNo: string
  name: string
  role: Role
  email: string | null
  tenancyType: TenancyType
  /** 소속 코드, 지점이면 지점 코드 (= 창고 코드, 지점마다 창고가 1개) */
  tenancyCode: string
  /** 첫 로그인이나 비밀번호 초기화 직후라 비밀번호 바꿔야 하는지 */
  passwordChangeRequired: boolean
}

type SessionState = {
  user: SessionUser | null
  /** API 요청 헤더에 붙일 토큰 - (임시 계정 로그인은 토큰 X로 null) */
  accessToken: string | null
  /** 로그인 시간이 지나 자동으로 로그아웃됐는지 (로그인 화면 안내용) */
  expired: boolean
  login: (user: SessionUser, accessToken?: string) => void
  /** 재발급 받은 엑세스 토큰으로 바꿈 (리프레시 토큰은 서버가 HttpOnly 쿠키로 관리) */
  setAccessToken: (accessToken: string) => void
  /** 마이페이지에서 바꾼 이메일을 로그인 정보에도 반영 */
  setEmail: (email: string | null) => void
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
      setAccessToken: (accessToken) => set({ accessToken }),
      setEmail: (email) =>
        set((state) => (state.user ? { user: { ...state.user, email } } : {})),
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
