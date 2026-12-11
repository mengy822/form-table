import { onActivated, onMounted, toValue, type MaybeRefOrGetter } from 'vue'
import { isDirty, clearDirty } from '../dirtyFlag'

/**
 * 列表页刷新接入
 * 首次挂载不检查（挂载时清理同名脏标记，首次挂载天然是新数据），
 * 仅在 keep-alive 页面被重新激活（onActivated）时检查脏标记并刷新。
 *
 * @param key        列表唯一标识，与 markDirty 的 key 对应；支持 getter，便于取激活时的当前路由 name
 * @param fetchFn    刷新函数（拉取列表数据）
 */
export function useListRefresh(
  key: MaybeRefOrGetter<string>,
  fetchFn: () => void | Promise<void>,
): void {
  let mounted = false
  onMounted(() => {
    mounted = true
    const refreshKey = toValue(key)
    if (refreshKey) clearDirty(refreshKey)
  })
  onActivated(() => {
    if (!mounted) return
    const refreshKey = toValue(key)
    if (!refreshKey || !isDirty(refreshKey)) return
    clearDirty(refreshKey)
    fetchFn()
  })
}
