import { Badge } from '@/shared/ui/badge/Badge'
import { SO_PRIORITY_LABEL } from '../model/labels'

/** 긴급 표시: 상태 배지 (거절 등 빨간 바탕)와 헷갈리지 않게 빨간 테두리로 */
export function UrgentBadge() {
  return (
    <Badge tone="red" variant="outline">
      {SO_PRIORITY_LABEL.URGENT}
    </Badge>
  )
}
