// 404 페이지를 찾을 수 없습니다

import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button/Button'
import { StateView } from '@/shared/ui/state-view/StateView'

// 404 페이지를 찾을 수 없음, 첫 화면 주소(/)로 보내면 HomeRedirect가 역할별 첫 화면으로 보낸다
export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <StateView
      icon="search"
      title="페이지를 찾을 수 없습니다"
      description="주소가 바뀌었거나 없는 페이지입니다. 주소를 다시 확인해 주세요."
      actions={
        <Button variant="primary" onClick={() => navigate('/')}>
          첫 화면으로 이동
        </Button>
      }
    />
  )
}
