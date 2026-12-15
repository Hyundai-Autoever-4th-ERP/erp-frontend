import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useSessionStore } from '../session/sessionStore'

/** 백엔드 공통 응답 모양 */
type ApiResponse<T> = {
  success: boolean
  data: T
  error: { code: string; message: string } | null
}

/**
 * API 실패
 * - code: 백엔드 오류 코드 (예: INVALID_CREDENTIALS), 화면에서 경우를 나눌 때 씀
 * - message: 사용자에게 보여줄 문구
 * - status: HTTP 상태 코드 (서버에 연결하지 못했으면 x)
 */
export class ApiError extends Error {
  code: string
  status?: number

  constructor(code: string, message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

// 개발 서버에서는 vite.config.ts의 프록시가 /api 요청을 백엔드로 전달한다
const http = axios.create({ baseURL: '/api', timeout: 10_000 })

// 로그인한 상태면 모든 요청에 토큰을 붙인다
http.interceptors.request.use((config) => {
  const { accessToken } = useSessionStore.getState()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

/**
 * 재발급 결과
 * - 새 액세스 토큰: 성공
 * - 'invalid': refreshToken이 만료됐거나 폐기됨 (다시 로그인해야 함)
 * - 'error': 서버에 닿지 못함 (로그인은 유지하고 원래 요청만 실패 처리)
 */
type RefreshResult = string | 'invalid' | 'error'

// 진행 중인 재발급 (여러 요청이 동시에 401을 받아도 재발급은 한 번만)
let refreshing: Promise<RefreshResult> | null = null

/**
 * refreshToken으로 새 토큰 2개를 받아 세션에 저장 (POST /api/auth/refresh)
 * - 쓴 refreshToken은 바로 폐기되므로 반드시 한 번만 요청해야 함
 * - http가 아닌 axios로 직접 보냄 (401이 나도 재발급을 다시 시도하지 않게)
 */
function refreshTokens(): Promise<RefreshResult> {
  refreshing ??= (async (): Promise<RefreshResult> => {
    const { refreshToken } = useSessionStore.getState()
    if (!refreshToken) return 'invalid'
    try {
      const response = await axios.post<
        ApiResponse<{ accessToken: string; refreshToken: string }>
      >('/api/auth/refresh', { refreshToken }, { timeout: 10_000 })
      const { accessToken, refreshToken: nextRefreshToken } = response.data.data
      useSessionStore.getState().setTokens(accessToken, nextRefreshToken)
      return accessToken
    } catch (error) {
      const status = error instanceof AxiosError ? error.response?.status : 0
      return status && status < 500 ? 'invalid' : 'error'
    }
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

// 401 (액세스 토큰 만료)이면 재발급 받아 원래 요청을 한 번 다시 보낸다
// - 로그인 요청의 401 (비밀번호 틀림)은 토큰이 없을 때라 해당 없음
// - 재발급이 안 되면 세션을 지운다 -> RequireAuth가 로그인 화면으로 보냄
http.interceptors.response.use(undefined, async (error) => {
  const original = (error instanceof AxiosError ? error.config : undefined) as
    (InternalAxiosRequestConfig & { retried?: boolean }) | undefined
  const { accessToken } = useSessionStore.getState()
  if (
    !(error instanceof AxiosError) ||
    error.response?.status !== 401 ||
    !original ||
    original.retried ||
    !accessToken
  ) {
    return Promise.reject(error)
  }
  original.retried = true

  // 이 요청을 보낸 사이 다른 요청이 이미 재발급했으면 새 토큰으로 바로 다시 보냄
  const sentToken = original.headers.Authorization
  const result =
    sentToken === `Bearer ${accessToken}` ? await refreshTokens() : accessToken

  if (result === 'invalid') {
    useSessionStore.getState().expire()
    return Promise.reject(error)
  }
  if (result === 'error') return Promise.reject(error)
  // 새 토큰은 요청 인터셉터가 세션에서 꺼내 붙임
  return http.request(original)
})

// axios 오류를 ApiError 하나로 맞춘다
function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof AxiosError) {
    const status = error.response?.status
    const body = error.response?.data as
      Partial<ApiResponse<unknown>> | undefined
    if (body?.error) {
      return new ApiError(body.error.code, body.error.message, status)
    }
    if (!error.response || (status && status >= 502 && status <= 504)) {
      return new ApiError(
        'NETWORK',
        '서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.',
      )
    }
    return new ApiError('UNKNOWN', '요청을 처리하지 못했습니다.', status)
  }
  return new ApiError('UNKNOWN', '요청을 처리하지 못했습니다.')
}

/** 요청을 보내고 공통 응답에서 data만 꺼내 돌려준다, 실패하면 ApiError를 던진다 */
async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await http.request<ApiResponse<T>>(config)
    const body = response.data
    if (!body.success) {
      throw new ApiError(
        body.error?.code ?? 'UNKNOWN',
        body.error?.message ?? '요청을 처리하지 못했습니다.',
        response.status,
      )
    }
    return body.data
  } catch (error) {
    throw toApiError(error)
  }
}

/**
 * 공통 API 요청 함수
 * 예: api.post<LoginResponse>('/auth/login', { employeeNumber, password })
 */
export const api = {
  get: <T>(url: string, params?: object) =>
    request<T>({ method: 'GET', url, params }),
  post: <T>(url: string, data?: unknown) =>
    request<T>({ method: 'POST', url, data }),
  put: <T>(url: string, data?: unknown) =>
    request<T>({ method: 'PUT', url, data }),
  patch: <T>(url: string, data?: unknown) =>
    request<T>({ method: 'PATCH', url, data }),
  delete: <T>(url: string) => request<T>({ method: 'DELETE', url }),
}
