import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * 입력이 있는 채로 화면을 떠나려 하면 막기 (작성 화면 공용)
 * - 앱 안에서 이동: blocker.state가 'blocked'가 되면 화면이 확인 모달을 띄우고 proceed(나가기) 또는 reset(계속 작성)
 * - 새로고침, 탭 닫기: 브라우저 기본 확인 창
 * - 저장에 성공해서 이동할 때는 allowLeave()를 먼저 불러서 막지 않음
 */
export function useLeaveGuard(dirty: boolean) {
  const allowed = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !allowed.current &&
      currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!dirty) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) =>
      event.preventDefault()
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  return {
    blocker,
    allowLeave: () => {
      allowed.current = true
    },
  }
}
