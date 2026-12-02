import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button/Button'
import { StateView } from '@/shared/ui/state-view/StateView'

/**
 * ST-03 화면 오류
 * 화면을 그리다 예상하지 못한 오류가 나면 라우터가 흰 화면 대신 보여주는 화면 (errorElement)
 * API 호출 실패는 여기 X, 각 화면이 TanStack Query 오류 상태로 StateView 보여줌
 */

export function ErrorPage() {
  const navigate = useNavigate()
  // 처음 한 번만 실행되고, 그 값이 유지되도록 함
  // 'sv-SE' 형식이 2026-12-01 14:30:05 모양 -> 날짜 라이브러리 별도 사용 없이 사용
  const [occurredAt] = useState(() =>
    // 시각 정하기
    new Date().toLocaleString('sv-SE').slice(0, 16),
  )

  return (
    <StateView
      icon="alert"
      tone="red"
      title="화면을 표시하지 못했습니다"
      description="일시적인 문제일 수 있으니 다시 시도해 주세요. 문제가 계속되면 발생 시각과 함께 시스템 관리자에게 알려 주세요."
      code={`발생 시각 ${occurredAt}`}
      actions={
        <>
          <Button variant="primary" icon="refresh" onClick={() => navigate(0)}>
            다시 시도
          </Button>
          <Button onClick={() => navigate('/')}>첫 화면으로 이동</Button>
        </>
      }
    />
  )
}
