import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDebouncedValue } from './useDebouncedValue'

// 쪽 크기 선택지 기본값 (Pagination 기본 선택지와 동일)
const PAGE_SIZES = [20, 50, 100]
const DEFAULT_PAGE_SIZE = 20

/** 주소 값이 허용된 값 중 하나면 그 값, 아니면 undefined (잘못된 주소값 거르기) */
export function oneOf<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
) {
  return allowed.find((item) => item === value)
}

/**
 * 목록 화면의 검색 조건을 주소(쿼리스트링)에 두는 훅
 * - 상세에서 뒤로 가거나 새로고침해도 같은 조건으로 보이고, 주소 공유 가능
 * - 기본값은 주소에 쓰지 않음 (값이 없거나 빈 문자열이면 주소에서 지움)
 * - 쪽 번호 말고 다른 조건이 바뀌면 1쪽으로 돌아감
 * - 검색어는 입력 칸 값 (Keyword)과 조회에 쓰는 값(query)을 따로 둠
 * 입력이 0.3초 멈추면 주소에 쓰고 글자마다 뒤로 가기 기록이 쌓이지 않게 replace로 씀
 * - pageSizes, defaultPageSize: 화면마다 쪽 크기 선택지가 다를 때 (예: 사용자 목록 10, 20, 50)
 */
export function useListParams({
  pageSizes = PAGE_SIZES,
  defaultPageSize = DEFAULT_PAGE_SIZE,
}: { pageSizes?: number[]; defaultPageSize?: number } = {}) {
  const [searchParams, setSearchParams] = useSearchParams()

  /** 주소 값 읽기, 없거나 빈 문자열이면 undefined */
  const get = (key: string) => searchParams.get(key) || undefined

  // 1 이상의 정수가 아니면 1쪽
  const pageValue = Number(get('page'))
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1

  // 선택지에 없는 크기면 기본 크기
  const sizeValue = Number(get('size'))
  const pageSize = pageSizes.includes(sizeValue) ? sizeValue : defaultPageSize

  /**
   * 조건 바꾸기
   * - 값이 undefined나 빈 문자열이면 주소에서 지움
   * - page를 같이 넘기지 않으면 1쪽으로 돌아감
   */
  const update = (
    changes: Record<string, string | undefined>,
    options?: { replace?: boolean },
  ) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      if (!('page' in changes)) next.delete('page')
      return next
    }, options)
  }

  const setPage = (value: number) =>
    update({ page: value > 1 ? String(value) : undefined })
  const setPageSize = (value: number) =>
    update({ size: value !== defaultPageSize ? String(value) : undefined })

  // 검색어: 조회에는 주소 값을 쓰고, 입력 칸은 화면 상태로 둠
  const query = get('keyword')?.trim() ?? ''
  const [keyword, setKeyword] = useState(query)
  const debouncedKeyword = useDebouncedValue(keyword.trim())
  // 마지막으로 입력 칸과 주소를 맞춘 검색어
  const syncedKeyword = useRef(query)

  // 입력이 멈추면 주소에 씀 (replace라서 글자마다 기록이 쌓이지 않음)
  // useEffectEvent: 검색어가 바뀔 때만 실행하고, 안에서는 항상 최신 주소 값을 씀
  const writeKeyword = useEffectEvent((value: string) => {
    if (value === syncedKeyword.current) return
    syncedKeyword.current = value
    update({ keyword: value }, { replace: true })
  })
  useEffect(() => {
    writeKeyword(debouncedKeyword)
  }, [debouncedKeyword])

  // 뒤로 가기, 메뉴 클릭처럼 주소가 바깥에서 바뀌면 입력 칸도 맞춤
  useEffect(() => {
    if (query === syncedKeyword.current) return
    syncedKeyword.current = query
    setKeyword(query)
  }, [query])

  /** 검색어와 넘긴 조건을 모두 지움 (상태 탭처럼 남길 조건은 넘기지 않음) */
  const reset = (keys: string[]) => {
    setKeyword('')
    syncedKeyword.current = ''
    update(Object.fromEntries([...keys, 'keyword'].map((key) => [key, ''])))
  }

  return {
    get,
    update,
    page,
    pageSize,
    pageSizes,
    setPage,
    setPageSize,
    keyword,
    setKeyword,
    query: query || undefined,
    reset,
  }
}
