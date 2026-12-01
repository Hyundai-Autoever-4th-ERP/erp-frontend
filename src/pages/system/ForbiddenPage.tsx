import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button/Button'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'

type ForbiddenPageProps = {
  /** 요청한 화면의 메뉴 이름, 메뉴에 없는 주소면 비워 둔다 */
  pageName?: string
  /** 역할별 첫 화면 주소와 메뉴 이름 */
  homePath: string
  homeLabel?: string
}

/**
 * ST-05 권한 없음
 * pages는 app(메뉴, 권한 표)을 import할 수 없어서, 필요한 값은 RequireRole이 계산해 넘김
 */

export function ForbiddenPage({
  pageName,
  homePath,
  homeLabel = '첫',
}: ForbiddenPageProps) {
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        title="접근 권한이 없습니다"
        description={pageName && `요청한 페이지: ${pageName}`}
      />
      <StateView
        icon="shield"
        tone="amber"
        title="이 화면을 볼 수 있는 권한이 없습니다"
        description="현재 역할로는 이용할 수 없는 화면입니다. 필요하면 시스템 관리자에게 문의하세요."
        actions={
          <>
            <Button variant="primary" onClick={() => navigate(homePath)}>
              {homeLabel} 화면으로 이동
            </Button>
            <Button onClick={() => navigate(-1)}>이전 페이지</Button>
          </>
        }
      />
    </>
  )
}
