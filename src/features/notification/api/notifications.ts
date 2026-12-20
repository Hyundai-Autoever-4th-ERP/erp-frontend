import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  Notification,
  NotificationListParams,
  NotificationPage,
} from '../model/types'

// 새 알림을 확인하는 간격 (변경 신호 연결 전까지는 주기 조회)
const POLL_MS = 30_000
// 패널에 보이는 최근 알림 수
export const PANEL_SIZE = 20
// 서버가 한 번에 주는 최대 건수
const MAX_SIZE = 100

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (params: NotificationListParams) =>
    ['notifications', 'list', params] as const,
}

/** 내 알림 목록 (GET /api/v1/notifications, 최신순, 로그인한 사용자 본인 것만) */
export function getNotifications(params: NotificationListParams) {
  return api.get<NotificationPage>('/v1/notifications', params)
}

/**
 * 안 읽은 알림 수 (상단바 배지)
 * - 개수 API가 없어서 안 읽은 알림을 1건만 불러 전체 건수를 씀
 * - 30초마다, 그리고 창으로 돌아올 때 다시 확인
 */
export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: notificationKeys.list({ read: false, page: 0, size: 1 }),
    queryFn: () => getNotifications({ read: false, page: 0, size: 1 }),
    select: (page) => page.totalElements,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
  })
}

/** 알림 패널 목록 (패널이 열려 있을 때만 조회) */
export function useNotifications({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: notificationKeys.list({ page: 0, size: PANEL_SIZE }),
    queryFn: () => getNotifications({ page: 0, size: PANEL_SIZE }),
    enabled,
    refetchInterval: enabled ? POLL_MS : false,
  })
}

/** 읽음 처리 (PATCH /api/v1/notifications/{id}/read, 이미 읽었으면 그대로) */
export function markNotificationRead(id: number) {
  return api.patch<Notification>(`/v1/notifications/${id}/read`)
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markNotificationRead,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}

/**
 * 모두 읽음 (전체 읽음 API가 없어서 안 읽은 알림을 불러와 하나씩 읽음 처리)
 * - 한 번에 최대 100건, 더 있으면 남은 개수가 배지에 남음
 * - 일부가 실패해도 나머지는 처리하고 실패 수를 돌려줌
 */
export async function markAllNotificationsRead() {
  const unread = await getNotifications({
    read: false,
    page: 0,
    size: MAX_SIZE,
  })
  const results = await Promise.allSettled(
    unread.content.map((notification) => markNotificationRead(notification.id)),
  )
  return {
    total: results.length,
    failed: results.filter((result) => result.status === 'rejected').length,
  }
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}
