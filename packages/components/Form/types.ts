import type { Ref } from 'vue'
import type { queryInnerType } from '../js/types'

/** 由列配置数组推导的行数据（内联，避免跨 SFC 类型导入解析问题） */
type RowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]: any
} & {
  [key: string]: any
}

/** 表单项 ref */
export type FormItemRef = {
  prop?: string
  fields?: Array<{ prop: string }>
  validate: () => Promise<boolean> | boolean
  clearValidate: () => void
}

/** 搜索表单暴露给父组件的方法与状态；T 跟随搜索列配置推导 */
export interface MyFormExposed<
  T extends readonly { prop: string }[] = readonly { prop: string }[],
> {
  fold: Ref<boolean>
  dynamicRefMap: Ref<Record<string, FormItemRef | null>>
  formPlusMain: Ref<HTMLElement | null>
  buttons: Ref<HTMLElement | null>
  searchValue: Ref<RowDataOf<T> & queryInnerType>
  updateData: <K extends keyof (RowDataOf<T> & queryInnerType)>(
    prop: K,
    data: (RowDataOf<T> & queryInnerType)[K],
  ) => void
  getData: <K extends keyof (RowDataOf<T> & queryInnerType)>(
    prop: K,
  ) => (RowDataOf<T> & queryInnerType)[K]
  searchFun: (fun?: string) => void
}
