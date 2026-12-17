import { useEffect, useState } from 'react'
import { addDays, daysBetween, isDateString, today } from './date'
import type { useListParams } from './useListParams'

type ListParams = Pick<ReturnType<typeof useListParams>, 'get' | 'update'>

type PeriodOptions = {
  /** 주소에 시작일이 없을 때 종료일 며칠 전부터 (예: 30이면 30일 전) */
  defaultDaysAgo: number
  /** 시작일, 종료일 포함 최대 일수 (기본 365, 서버도 넘으면 400) */
  maxDays?: number
  /** 콘솔 경고 앞에 붙일 화면 이름 (예: 재고 이력) */
  screen: string
}

/**
 * 주소의 기간(from, to) 읽기와 바꾸기 (재고 이력, 발주 요청 목록 공용)
 * - 없으면 오늘과 그 defaultDaysAgo일 전, 잘못된 날짜는 무시하고 콘솔에 경고
 * - 시작일이 종료일보다 늦으면 reversed (화면은 조회를 막음)
 * - 날짜 칸에서 최대 일수를 넘게 고르면 반대쪽 날짜를 맞추고 notice로 안내
 * - 주소로 최대 일수를 넘게 들어오면 시작일을 잘라서 주소를 고침
 */
export function usePeriodParams(
  { get, update }: ListParams,
  { defaultDaysAgo, maxDays = 365, screen }: PeriodOptions,
) {
  // 날짜를 맞췄을 때 날짜 칸 아래 안내
  const [notice, setNotice] = useState<string>()

  const rawFrom = get('from')
  const rawTo = get('to')
  const to = isDateString(rawTo) ? rawTo : today()
  const from = isDateString(rawFrom) ? rawFrom : addDays(to, -defaultDaysAgo)
  const reversed = from > to
  const tooLong = !reversed && daysBetween(from, to) >= maxDays

  useEffect(() => {
    if (rawFrom && !isDateString(rawFrom)) {
      console.warn(`[${screen}] 잘못된 시작일을 무시했습니다: ${rawFrom}`)
    }
    if (rawTo && !isDateString(rawTo)) {
      console.warn(`[${screen}] 잘못된 종료일을 무시했습니다: ${rawTo}`)
    }
  }, [rawFrom, rawTo, screen])

  useEffect(() => {
    if (!tooLong) return
    const clamped = addDays(to, -(maxDays - 1))
    console.warn(
      `[${screen}] 최대 ${maxDays}일이라 시작일을 ${clamped}로 맞췄습니다: ${from}`,
    )
    update({ from: clamped }, { replace: true })
  }, [tooLong, from, to, maxDays, screen, update])

  // 시작일을 바꿈: 최대 일수를 넘으면 종료일을 당겨서 맞춤
  const changeFrom = (value: string) => {
    if (!isDateString(value)) return
    if (value <= to && daysBetween(value, to) >= maxDays) {
      const nextTo = addDays(value, maxDays - 1)
      setNotice(
        `최대 ${maxDays}일까지 조회할 수 있어 종료일을 ${nextTo}로 맞췄습니다.`,
      )
      update({ from: value, to: nextTo })
      return
    }
    setNotice(undefined)
    update({ from: value, to: rawTo })
  }

  // 종료일을 바꿈: 최대 일수를 넘으면 시작일을 당겨서 맞춤
  const changeTo = (value: string) => {
    if (!isDateString(value)) return
    if (from <= value && daysBetween(from, value) >= maxDays) {
      const nextFrom = addDays(value, -(maxDays - 1))
      setNotice(
        `최대 ${maxDays}일까지 조회할 수 있어 시작일을 ${nextFrom}로 맞췄습니다.`,
      )
      update({ from: nextFrom, to: value })
      return
    }
    setNotice(undefined)
    // 기본 시작일을 쓰고 있었으면 바뀐 종료일 기준이 아니라 지금 보이는 날짜로 고정
    update({ from, to: value })
  }

  return {
    from,
    to,
    reversed,
    /** 주소를 고치는 중이라 조회하면 안 되는 상태 */
    invalid: reversed || tooLong,
    notice,
    changeFrom,
    changeTo,
    clearNotice: () => setNotice(undefined),
  }
}
