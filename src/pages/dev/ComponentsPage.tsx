import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button/Button'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Badge } from '@/shared/ui/badge/Badge'
import { Notice } from '@/shared/ui/notice/Notice'
import { CardPreview } from './CardPreview'
import { ChoicePreview } from './ChoicePreview'
import { FormPreview } from './FormPreview'
import { ListToolsPreview } from './ListToolsPreview'
import { OverlayPreview } from './OverlayPreview'
import { PaginationPreview } from './PaginationPreview'
import { TablePreview } from './TablePreview'

/**
 * 공통 컴포넌트 미리보기 - (/dev/components, 개발 서버에만 등록)
 * 새 부품 만들면 여기에서 화면으로 확인한다
 */
export function ComponentsPage() {
  return (
    <div className="mx-auto flex max-w-300 flex-col gap-10 px-7 py-10">
      <h1 className="text-title-page text-ink">공통 컴포넌트</h1>
      <Section title="Button">
        <div className="flex flex-wrap items-center gap-2">
          <Button>기본</Button>
          <Button variant="primary" icon="plus">
            구매주문 등록
          </Button>
          <Button variant="danger">거절</Button>
          <Button variant="dangerFill">삭제</Button>
          <Button variant="link" icon="chevRight">
            전체 보기
          </Button>
          <Button disabled>비활성</Button>
          <Button variant="primary" busy>
            저장 중
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">기본</Button>
          <Button size="sm" variant="primary" icon="check">
            승인
          </Button>
          <Button size="sm" variant="danger">
            {' '}
            거절
          </Button>
          <Button size="sm" disabled>
            비활성
          </Button>
        </div>
      </Section>

      <Section title="Badge">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">승인됨</Badge>
          <Badge tone="green">입고 완료</Badge>
          <Badge tone="amber">승인 대기</Badge>
          <Badge tone="red">재고 부족</Badge>
          <Badge tone="gray">취소</Badge>
        </div>
      </Section>

      <Section title="Notice">
        <Notice>
          비밀번호를 잊었다면 시스템 관리자에게 초기화를 요청하세요.
        </Notice>
        <Notice tone="warn">안전재고 미만 품목이 11개 있습니다.</Notice>
        <Notice tone="danger">사번 또는 비밀번호가 올바르지 않습니다.</Notice>
        <Notice tone="danger" title="정지된 계정입니다.">
          로그인할 수 없습니다. 계정 정지 해제는 시스템 관리자에게 요청하세요.
        </Notice>
        <Notice tone="success" action={<Button size="sm">상세 보기</Button>}>
          PO-2026-0087 입고 처리를 완료했습니다.
        </Notice>
      </Section>

      <Section title="Table">
        <TablePreview />
      </Section>

      <Section title="Pagination">
        <PaginationPreview />
      </Section>

      <Section title="SegmentedTabs, FilterBar">
        <ListToolsPreview />
      </Section>

      <Section title="Card, KeyValue">
        <CardPreview />
      </Section>

      <Section title="FormField, Input, PasswordInput">
        <FormPreview />
      </Section>

      <Section title="Select, Textarea, RadioGroup, Checkbox">
        <ChoicePreview />
      </Section>

      <Section title="Modal, Toast, DropdownMenu">
        <OverlayPreview />
      </Section>

      <Section title="PageHeader">
        <PageHeader
          title="재고 조회"
          description="창고별 재고와 안전재고 상태를 확인합니다."
          actions={<Button variant="primary">재고 조정</Button>}
        />
      </Section>

      <Section title="StateView">
        <StateView
          icon="search"
          title="조건에 맞는 재고가 없습니다"
          description="검색이나 필터를 바꿔 다시 찾아보세요."
          actions={<Button>필터 초기화</Button>}
        />
      </Section>
    </div>
  )
}

// 부품 하나의 예시 묶음: 이름과 예시
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title-card text-ink">{title}</h2>
      {children}
    </section>
  )
}
