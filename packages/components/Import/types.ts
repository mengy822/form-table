/** 由列配置数组推导的行数据（内联，避免跨 SFC 类型导入解析问题） */
type RowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]: any
} & {
  [key: string]: any
}

/** 导入组件暴露给父组件的方法；T 为表单列，E 为错误列 */
export interface MyImportExposed<
  T extends readonly { prop: string }[] = readonly { prop: string }[],
  E extends readonly { prop: string }[] = readonly { prop: string }[],
> {
  init: (
    data: RowDataOf<T> | Promise<RowDataOf<T>>,
    openCb?: (dynamicComputedMap: RowDataOf<T>, initData: RowDataOf<T>) => void,
  ) => Promise<void>
  close: () => void
  updateData: <K extends keyof RowDataOf<T>>(prop: K, data: RowDataOf<T>[K]) => void
  getData: <K extends keyof RowDataOf<T>>(prop: K) => RowDataOf<T>[K] | undefined
  submit: (
    e?: RowDataOf<T>,
    cb?: (flag: boolean | Promise<unknown>, cb: (flag: boolean, data: unknown) => void) => void,
  ) => Promise<void>
}
