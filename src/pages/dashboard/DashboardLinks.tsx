import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button/Button'

// 하단 전체 보기 링크 (도메인 화면으로)
const LINKS = [
  { label: '재고 전체 보기', to: '/inventory' },
  { label: '구매 전체 보기', to: '/purchase-orders' },
  { label: '발주 전체 보기', to: '/sales-orders' },
]

export function DashboardLinks() {
  const navigate = useNavigate()
  return (
    <div className="flex justify-end gap-4">
      {LINKS.map((link) => (
        <Button
          key={link.to}
          variant="link"
          icon="arrowRight"
          onClick={() => navigate(link.to)}
        >
          {link.label}
        </Button>
      ))}
    </div>
  )
}
