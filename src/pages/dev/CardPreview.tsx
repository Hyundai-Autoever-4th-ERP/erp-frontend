import { useState } from 'react'
import { Badge } from '@/shared/ui/badge/Badge'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { CellLink, CellNumber, CellTwo } from '@/shared/ui/table/cells'

// 미리보기용 카드와 항목 값. IV-01 상세 패널, MY-01 계정 카드, PO-03 기본 정보 모양
export function CardPreview() {
  const [panelOpen, setPanelOpen] = useState(true)

  return (
    <div className="flex flex-wrap items-start gap-4">
      {panelOpen ? (
        <Card
          title="브레이크 패드 (전륜)"
          badges={<Badge tone="amber">안전재고 미만</Badge>}
          onClose={() => setPanelOpen(false)}
          className="w-82.5"
        >
          <KeyValue
            labelWidth={76}
            items={[
              { label: 'SKU', value: 'BP-FR-001' },
              { label: '분류', value: '제동' },
              { label: '부품 상태', value: <Badge tone="green">활성</Badge> },
              { label: '현재고', value: <CellNumber value={24} /> },
              { label: '부족', value: <CellNumber value={16} tone="red" /> },
              {
                label: '입고 예정',
                value: (
                  <CellTwo
                    main={
                      <CellLink to="/purchase-orders/89">PO-2026-0089</CellLink>
                    }
                    sub="11-28 +50"
                  />
                ),
              },
            ]}
          />
        </Card>
      ) : (
        <Button onClick={() => setPanelOpen(true)}>상세 패널 다시 열기</Button>
      )}

      <Card title="계정" right="최근 로그인 기준" className="w-90">
        <KeyValue
          labelWidth={110}
          items={[
            { label: '상태', value: <Badge tone="green">활성</Badge> },
            { label: '등록일', value: '2026-01-05' },
            { label: '마지막 로그인', value: '2026-11-26 08:40' },
          ]}
        />
      </Card>

      <Card
        title="기본 정보"
        right={<Button size="sm">수정</Button>}
        className="min-w-90 flex-1"
      >
        <KeyValue
          items={[
            { label: '공급사', value: '대한브레이크 (VD-001)' },
            { label: '납기 희망일', value: '2026-12-03' },
            {
              label: '메모',
              value:
                '평일 09~17시 하차 가능, 본사 중앙창고 2번 도크. 월말 정산 30일',
            },
          ]}
        />
      </Card>
    </div>
  )
}
