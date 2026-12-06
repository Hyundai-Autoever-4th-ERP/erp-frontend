import { useEffect, useState } from 'react'

/**
 * 값이 바뀐 뒤 delay(ms)동안 더 바뀌지 않으면 그 때 바뀐 값을 돌려줌
 * 검색어 글자마다 조회하지 않고, 입력 멈췄을 때 한 번만 조회할 때 사용
 */
export function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    // 그 사이 값이 또 바뀌면 이전 타이머 취소
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
