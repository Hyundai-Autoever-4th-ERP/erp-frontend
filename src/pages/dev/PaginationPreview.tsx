import { useState } from 'react'
import { Pagination } from '@/shared/ui/pagination/Pagination'

// 미리보기용 페이지네이션, 쪽당 개수를 바꾸면 1쪽으로 돌아간다
export function PaginationPreview() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  return (
    <>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={3412}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
      />
      <Pagination page={2} pageSize={20} total={45} onPageChange={() => {}} />
    </>
  )
}
