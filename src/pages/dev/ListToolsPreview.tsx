import { useState } from 'react'
import { Button } from '@/shared/ui/button/Button'
import { FilterBar } from '@/shared/ui/filter-bar/FilterBar'
import { SegmentedTabs } from '@/shared/ui/segmented-tabs/SegmentedTabs'

type StockTab = 'ALL' | 'OUT' | 'LOW' | 'OK'

// 미리보기용 상태 탭과 검색 필터 - 실제 화면처럼 값은 상태로 들고 있는다
export function ListToolsPreview() {
  const [tab, setTab] = useState<StockTab>('ALL')
  const [keyword, setKeyword] = useState('')
  const [warehouse, setWarehouse] = useState<string>()
  const [category, setCategory] = useState<string>()

  return (
    <>
      <SegmentedTabs
        items={[
          { value: 'ALL', label: '전체', count: 3412 },
          { value: 'OUT', label: '재고 없음', count: 6 },
          { value: 'LOW', label: '안전재고 미만', count: 21 },
          { value: 'OK', label: '정상', count: 3385 },
        ]}
        value={tab}
        onChange={setTab}
      />
      <FilterBar
        search={{
          value: keyword,
          onChange: setKeyword,
          placeholder: 'SKU 또는 부품명 검색',
        }}
        filters={[
          {
            key: 'warehouse',
            label: '창고',
            value: warehouse,
            options: [
              { value: '본사 중앙창고', label: '본사 중앙창고' },
              { value: '강남지점 창고', label: '강남지점 창고' },
            ],
            onSelect: setWarehouse,
            onClear: () => setWarehouse(undefined),
          },
          {
            key: 'category',
            label: '분류',
            value: category,
            options: [
              { value: '제동', label: '제동' },
              { value: '전장', label: '전장' },
            ],
            onSelect: setCategory,
            onClear: () => setCategory(undefined),
          },
        ]}
        onResetAll={() => {
          setKeyword('')
          setWarehouse(undefined)
          setCategory(undefined)
        }}
        right={
          <Button size="sm" icon="download">
            내려받기
          </Button>
        }
      />
      <p className="text-caption text-sub">
        탭: {tab}, 검색어: {keyword || '(없음)'}, 창고: {warehouse ?? '(없음)'},
        분류: {category ?? '(없음)'}
      </p>
    </>
  )
}
