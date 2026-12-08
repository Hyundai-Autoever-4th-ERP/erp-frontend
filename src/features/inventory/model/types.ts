/** HQ: 본사 창고, BRANCH: 지점 창고 (지점마다 창고 1개) */
export type WarehouseType = 'HQ' | 'BRANCH'

/** 창고(erp-inventory WarehouseResponse) */
export type Warehouse = {
  id: number
  /** 예) WH-HQ-001, WH-BR-001 (지점 창고 코드 = 지점 코드) */
  code: string
  name: string
  type: WarehouseType
  address: string
  /** 지점 창고에 부품을 보내는 본사 창고 코드, 본사 창고는 null */
  supplyWarehouseCode: string | null
  /** false면 비활성 */
  active: boolean
}

/** 창고 등록 요청 (POST /api/inventory/warehouses, 새 창고는 활성으로 시작) */
export type CreateWarehouseInput = Omit<Warehouse, 'id' | 'active'> // 서버에서 정하는 값 제외

/**
 * 창고 수정 요청 (PATCH /api/inventory/warehouses/{id}, 보낸 항목 바뀜)
 * - 코드 유형 변경 불가
 * - active: false는 비활성화, true는 다시 활성화
 */
export type UpdateWarehouseInput = Partial<
  Pick<Warehouse, 'name' | 'address' | 'active'>
> & {
  supplyWarehouseCode?: string
}
