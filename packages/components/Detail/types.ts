/** 由列配置数组推导的行数据（内联，避免跨 SFC 类型导入解析问题） */
type RowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]: any
} & {
  [key: string]: any
}

/**
 * init 的打开回调：组件内部调用 openCb(dataFinal.value)。
 * 兼容表格 RemoveCallback（忽略参数 / 只接 flag）与自定义 (data) => {} 两种传法。
 */
export type DetailInitCallback = (data?: any) => void

/** 详情组件暴露给父组件的方法；T 跟随列配置推导 */
export interface MyDetailExposed<
  T extends readonly { prop: string }[] = readonly { prop: string }[],
> {
  /** 初始化详情数据 */
  init: (data: RowDataOf<T> | Promise<unknown>, openCb?: DetailInitCallback) => Promise<void>
  /** 关闭详情弹窗 */
  close: () => void
  /** 更新指定字段的数据：data 类型由传入的 prop 字段类型决定 */
  updateData: <K extends keyof RowDataOf<T>>(prop: K, data: RowDataOf<T>[K]) => void
  /** 获取指定字段的数据：返回值类型由传入的 prop 字段类型决定 */
  getData: <K extends keyof RowDataOf<T>>(prop: K) => RowDataOf<T>[K] | undefined
}
