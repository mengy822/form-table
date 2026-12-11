/** 由列配置数组推导的行数据类型（内联定义，避免跨 SFC 类型导入解析失败） */
type RowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]: any
} & {
  [key: string]: any
}

/**
 * init 的打开回调：组件内部会调用 openCb(dynamicComputedMap, initData)。
 * 兼容两种常见传法：直接传表格 RemoveCallback（忽略参数 / 只接 flag），或 (data, odata) => {}。
 * 参数声明为可选 + any，避免与 RemoveCallback 的 flag 签名冲突。
 */
export type EditInitCallback = (data?: any, initData?: any) => void

/** 编辑组件暴露给父组件的方法；泛型 T 跟随列配置推导 */
export interface MyEditExposed<
  T extends readonly { prop: string; [key: string]: any }[] = readonly {
    prop: string
    [key: string]: any
  }[],
> {
  /** 打开弹窗并初始化数据 */
  init: (
    data: RowDataOf<T> | Promise<RowDataOf<T>>,
    add?: boolean,
    openCb?: EditInitCallback,
  ) => Promise<void>
  /** 关闭弹窗 */
  close: () => void
  /** 更新指定字段：data 类型由 prop 对应字段推导 */
  updateData: <K extends keyof RowDataOf<T>>(prop: K, data: RowDataOf<T>[K]) => void
  /** 获取指定字段：返回值类型由 prop 对应字段推导 */
  getData: <K extends keyof RowDataOf<T>>(prop: K) => RowDataOf<T>[K]
  /** 触发表单提交 */
  submit: () => Promise<void>
}
