/**
 * 全局脏标记管理器
 * 语义：某个列表的数据自上次被读取后发生过变更，待读取时消费
 * 仅存内存，浏览器刷新后重置（刷新后页面重挂载，读新数据，行为一致）
 */
const dirtyKeys = new Set<string>()

/**
 * 标记一个或多个列表为脏
 * @param keys 列表唯一标识
 */
export function markDirty(...keys: string[]): void {
  keys.forEach((key) => {
    if (!key) return
    dirtyKeys.add(key)
  })
}

/**
 * 判断列表是否脏
 * @param key 列表唯一标识
 */
export function isDirty(key: string): boolean {
  return dirtyKeys.has(key)
}

/**
 * 清除某个列表的脏标记（读取后调用）
 * @param key 列表唯一标识
 */
export function clearDirty(key: string): void {
  dirtyKeys.delete(key)
}

/**
 * 调试用：查看当前所有脏标记
 */
export function getDirtyKeys(): string[] {
  return [...dirtyKeys]
}
