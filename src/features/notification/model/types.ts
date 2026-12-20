/** 알림 종류 (erp-notification EventType, 요약 문구는 서버가 붙임) */
export type NotificationType =
  | 'SO_REQUESTED'
  | 'SO_APPROVED'
  | 'SO_REJECTED'
  | 'SO_SHIPPED'
  | 'SO_ARRIVED'
  | 'PO_CONFIRMED'
  | 'PO_RECEIVED'
  | 'STOCK_LOW'

/** 알림 한 건 (erp-notification NotificationResponse) */
export type Notification = {
  id: number
  recipientEmployeeNumber: string
  /** 모르는 종류가 와도 화면이 깨지지 않게 문자열도 받음 */
  type: NotificationType | (string & {})
  /** 한 줄 요약 (서버가 종류별로 붙임) */
  summary: string
  /** 자세한 내용 (없을 수 있음) */
  body: string | null
  /** 보낸 서비스가 정한 원본 종류 (화면 이동은 type으로 판단) */
  sourceType: string | null
  /** 원본 번호 (예: SO-2026-0001, PO-2026-0001) */
  sourceId: string | null
  channel: string | null
  /** 만든 시각 (시간대 포함) */
  createdAt: string
  /** 읽은 시각, 안 읽었으면 null */
  readAt: string | null
}

/** 알림 목록 응답 (최신순) */
export type NotificationPage = {
  content: Notification[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  /** 다음 조회의 cursor, 마지막이면 null */
  nextCursor: string | null
}

/** 내 알림 목록 조회 조건 (GET /api/v1/notifications) */
export type NotificationListParams = {
  /** 생략하면 읽음 여부와 관계없이 */
  read?: boolean
  page: number
  /** 한 번에 최대 100건 */
  size: number
}
