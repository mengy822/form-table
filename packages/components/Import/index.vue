<!--
 * @Author: bst 1@1.com
 * @Date: 2025-09-25 09:39:07
 * @LastEditors: bst 1@1.com
 * @LastEditTime: 2026-01-07 15:51:56
 * @FilePath: G:/bst/xm/nsp_website_v3/src/components/FormTable/Edit/index.vue
 * @Description: 这是默认设置,可以在设置》工具》File Description中进行配置
 -->
<template>
  <MyEdit
    v-bind="{ ...props, ...attrs }"
    ref="myEditRef"
    :title="{ add: '导入' }"
    :submit-button-txt="{ add: '确定' }"
    @submit="submitFun"
    @close="handleClose"
  >
    <template #errorData>
      <!--      v-if="errorData && errorData.length > 0"-->
      <div class="errData" v-if="errorData && errorData.length > 0">
        <div class="title">错误信息</div>
        <el-table :data="errorData" style="width: 100%" height="250">
          <el-table-column
            v-for="item in errorColumn || []"
            :key="JSON.stringify(item)"
            :prop="item.prop"
            :label="item.label"
            :width="item.width"
          />
        </el-table>
      </div>
    </template>
  </MyEdit>
</template>
<script lang="ts" setup name="MyImport" generic="T extends readonly { prop: string }[] = readonly { prop: string }[], E extends readonly { prop: string }[] = readonly { prop: string }[]">

import { ref, useAttrs, useTemplateRef, VNode } from 'vue';
import MyEdit from '../Edit/index';
import { MyEditInstance } from '@/components/FormTable';
import { FormDialogProps } from '@/components/FormTable/Edit/index.vue';
import { TableRowDataOf } from '../utils';
import { MyImportExposed } from './types';

const myEditRef = useTemplateRef<MyEditInstance>('myEditRef');

  // ============ 行数据类型（由列配置 prop 推导） ============
type ImportRowData = TableRowDataOf<T>;
type ErrorRowData = TableRowDataOf<E>;


// 定义 Props 类型接口
type ImportDialogProps = FormDialogProps<T> & {
  errorColumn: E;
};

// 使用 withDefaults 定义 Props 并配置默认值
const props = withDefaults(defineProps<ImportDialogProps>(), {
  errorColumn: [] as unknown as E
});
const errorData = ref<ErrorRowData[]>([]);
const attrs = useAttrs();
//窗口关闭前事件
const handleClose = (cb: () => void) => {
  // emits('close');
  // cancelFun();
  errorData.value = [];
};

const init = async (
  data: ImportRowData | Promise<ImportRowData> = {} as ImportRowData,
  openCb: (dynamicComputedMap: ImportRowData, initData: ImportRowData) => void = () => {}
) => {
  myEditRef.value?.init(data, true, openCb);
};

// 父组件插槽（errorData 等），透传给 Edit 的插槽由 MyEdit 自身声明
defineSlots<{
  errorData?: (props: { data: ErrorRowData[] }) => VNode;
}>();

// submit 事件的回调函数类型
type SubmitCallback = (flag: boolean | Promise<any>) => void;

// 所有 Emit 事件的完整类型接口
interface MyImportEmits {
  (eventName: 'submit', data: ImportRowData, callback: SubmitCallback): void;

  (eventName: 'close'): void;
}

const emits = defineEmits<MyImportEmits>();
const cancelFun = () => {
  myEditRef.value?.close();
};
const updateData = <K extends keyof ImportRowData>(prop: K, data: ImportRowData[K]) => {
  myEditRef.value?.updateData(prop as string, data);
};

const getData = <K extends keyof ImportRowData>(prop: K): ImportRowData[K] | undefined => {
  return myEditRef.value?.getData(prop as string) as ImportRowData[K] | undefined;
};
const submitFun = async (e: ImportRowData = {} as ImportRowData, cb: (flag: boolean | Promise<any>, cb: (flag: boolean, data: any) => void) => void) => {
 emits('submit', { ...e } as ImportRowData, async (flag: boolean | Promise<unknown> = true, data: unknown = 'list') => {
    cb(flag, (flag, err) => {
      if (!flag) {
        const errdata = (err as Record<string, unknown>)?.[data as string];
        errorData.value = Array.isArray(errdata) ? (errdata as ErrorRowData[]) : errdata ? [errdata as ErrorRowData] : [];
      }
    });
  });
};
defineExpose<MyImportExposed<T, E>>({
  init,
  close: cancelFun,
  updateData,
  getData,
  submit: submitFun
});
</script>

<style scoped lang="scss">
//:deep(.editDialog) {
//  display: block;
//}

.errData {
  .title {
    font-size: 18px;
    font-weight: bold;
    color: var(--el-color-danger);
    margin-bottom: 20px;
  }
}
</style>
