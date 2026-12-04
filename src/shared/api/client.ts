import axios, { Axios, AxiosError, type AxiosRequestConfig } from 'axios'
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

// 토큰이 만료되면 (401) 세션을 지운다 -> RequireAuth가 로그인 화면으로 보냄
// 로그인 요청의 401 (비밀번호 틀림)은 토큰이 없을 때라 해당 없음
// 재발급 API 생성 이후 여기에 재발급 후 다시 요청
http.interceptors.response.use(undefined, (error) => {
    if (
        error instanceof AxiosError &&
        error.response?.status === 401 &&
        useSessionStore.getState().accessToken
    ) {
        useSessionStore.getState().expire()
    }
    return Promise.reject(error)
})

// axios 오류를 ApiError 하나로 맞춘다
function toApiError(error: unknown): ApiError {
    if (error instanceof ApiError) return error
    if (error instanceof AxiosError) {
        const status = error.response?.status
        const body = error.response?.data as Partial<ApiResponse<unknown>> | undefined
        if (body?.error) {
            return new ApiError(body.error.code, body.error.message, status)
        }
        if (!error.response) {
            return new ApiError(
                'NETWORK',
                '서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.'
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
    get: <T>(url: string, params?: object) => request<T>({ method: 'GET', url, params }),
    post: <T>(url: string, data?: unknown) => request<T>({ method: 'POST', url, data }),
    put: <T>(url: string, data?: unknown) => request<T>({ method: 'PUT', url, data }),
    patch: <T>(url: string, data?: unknown) => request<T>({ method: 'PATCH', url, data }),
    delete: <T>(url: string) => request<T>({ method: 'DELETE', url }),
}