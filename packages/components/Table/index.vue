txt
1922 行
编码

UTF-8
<!--
 * @Author: bst 1@1.com
 * @Date: 2025-11-05 10:45:28
 * @LastEditors: bst 1@1.com
 * @LastEditTime: 2026-01-08 09:20:51
 * @FilePath: G:/bst/xm/nsp_website_v3/src/components/FormTable/Table/index.vue
 * @Description: 这是默认设置,可以在设置》工具》File Description中进行配置
 -->
<template>
  <el-card shadow="hover" class="table-plus">
    <template #header v-if="showHeader">
      <slot name="header">
        <el-row :gutter="10">
          <el-col :span="1.5" v-if="hasAdd && proxyProps[`onAdd`]">
            <el-button :loading="operationLoading" type="primary" :plain="hasTableTopPlain" :icon="hasAddIcon" @click="handleAdd()">
              {{ typeof hasAdd !== 'boolean' ? hasAdd : '新增' }}
            </el-button>
          </el-col>
          <el-col :span="1.5" v-if="hasSelection && hasBatchRemove && proxyProps[`onBatchRemove`]">
            <el-button
              :loading="operationLoading"
              :disabled="multipleSelection.length == 0"
              :type="hasBatchRemoveType"
              :plain="hasTableTopPlain"
              :icon="hasBatchRemoveIcon"
              @click="handleBatchRemove()"
            >
              {{ typeof hasBatchRemove !== 'boolean' ? hasBatchRemove : '批量删除' }}
            </el-button>
          </el-col>
          <el-col :span="1.5" v-if="hasExport && proxyProps[`onExport`]">
            <el-button
              :loading="operationLoading"
              type="warning"
              :disabled="hasExportDisabled(queryParams, totalComputed) || dataListComputed.length === 0"
              :plain="hasTableTopPlain"
              :icon="hasExportIcon"
              @click="handleExport()"
            >
              {{ typeof hasExport !== 'boolean' ? hasExport : '导出' }}
            </el-button>
          </el-col>
          <el-col :span="1.5" v-if="hasImport && proxyProps[`onImport`]">
            <el-button :loading="operationLoading" type="info" :plain="hasTableTopPlain" :icon="hasImportIcon" @click="handleImport()">
              {{ typeof hasImport !== 'boolean' ? hasImport : '导入' }}
            </el-button>
          </el-col>
          <el-col :span="1.5" v-if="slots['tableOperation']">
            <slot name="tableOperation" :data="operationData" :plain="hasTableTopPlain" :loading="operationLoading"></slot>
          </el-col>
          <right-toolbar
            :search="proxyProps['onUpdate:showSearch']"
            v-model:showSearch="showSearch"
            v-model:columns="canHiddenColumns"
            @queryTable="handleQuery(undefined, false)"
          ></right-toolbar>
        </el-row>
      </slot>
    </template>
    <el-table
      :span-method="spanMethod"
      :show-summary="showSummaryFinal"
      :sum-text="sumText"
      :summary-method="summaryMethod"
      class="table-plus-main"
      :height="height || heightInner"
      :max-height="maxHeight || maxHeightInner || height"
      v-loading="loading"
      v-virtual="finalVirtualScrollConfig"
      @selection-change="handleSelectionChange"
      :tree-props="treeProps"
      ref="tableRef"
      :highlight-current-row="highlightCurrentRow"
      :current-row-key="currentRowKey"
      :row-class-name="rowClassName"
      :row-style="rowStyle"
      :cell-class-name="cellClassName"
      :cell-style="cellStyle"
      :header-row-class-name="headerRowClassName"
      :header-row-style="headerRowStyle"
      :header-cell-class-name="headerCellClassName"
      :header-cell-style="headerCellStyle"
      :row-key="rowKey"
      :empty-text="emptyText"
      :lazy="lazy"
      :load="loadFunComputed"
      :default-expand-all="defaultExpandAll"
      @expand-change="tableRowStatusChange"
      @sort-change="onSort"
      @current-change="handleCurrentChange"
      @cell-click="handleCellClick"
      @cell-dblclick="handleCellDblclick"
      @cell-contextmenu="handleCellContextmenu"
      @row-click="handleRowClick"
      @row-contextmenu="handleRowContextmenu"
      @row-dblclick="handleRowDblclick"
      @header-click="handleHeaderClick"
      @header-contextmenu="handleHeaderContextmenu"
    >
      <el-table-column
        v-if="hasSelectionComputed"
        type="selection"
        :reserve-selection="reserve"
        fixed="left"
        :selectable="typeof hasSelection === 'boolean' ? () => true : hasSelection"
        width="55"
      />
      <el-table-column
        :fixed="hasIndexFixed"
        v-if="hasIndexComputed"
        :width="computedIndexWidth"
        prop="index"
        :label="typeof hasIndex === 'boolean' ? '序号' : hasIndex"
      >
        <template #default="scope">
          <div class="index">
            {{ queryParams.pageSize * (queryParams.pageNum - 1) + (getRealIndex(scope && scope.$index) || 0) }}
          </div>
        </template>
      </el-table-column>

      <MyTableColumn
        :defaultBlock="defaultBlock"
        :searchValue="queryParams"
        :tableColumnFinal="tableColumnFinal.filter((item) => !item.showFun || (item.showFun && item.showFun()))"
        :align="align"
        :loading="operationLoading"
        v-bind="$attrs"
      ></MyTableColumn>

      <el-table-column :fixed="operationFixed" :align="operationAlign" :width="operationWidthComputed" v-if="hasOperationComputed">
        <template #header>
          <slot name="operationHeader">
            {{ typeof hasOperation === 'boolean' ? '操作' : hasOperation }}
          </slot>
        </template>
        <template #default="scope">
          <TableOperations
            :align="operationAlign"
            :scope="scope"
            :slots="slots"
            :more-button="moreButton"
            :more-button-trigger="moreButton"
            :more-button-type="moreButton"
            :query-params="queryParams"
            :has-operation-text="hasOperationText"
            :has-operation-link="hasOperationLink"
            :has-add-son="hasAddSon"
            :has-detail="hasDetail"
            :has-update="hasUpdate"
            :has-remove="hasRemove"
            :has-add-son-icon="hasAddSonIcon"
            :has-detail-icon="hasDetailIcon"
            :has-update-icon="hasUpdateIcon"
            :has-remove-icon="hasRemoveIcon"
            :has-remove-disable="hasRemoveDisable"
            :has-add-son-type="hasAddSonType"
            :has-detail-type="hasDetailType"
            :has-update-type="hasUpdateType"
            :has-remove-type="hasRemoveType"
            :proxy-props="proxyProps"
            :hasOperationName="!hasOperationName"
            :operationLoading="operationLoading"
            :get-slot-content="
              getSlotContent({
                data: scope.row,
                index: queryParams.pageSize * (queryParams.pageNum - 1) + scope.$index + 1,
                text: hasOperationText,
                link: hasOperationLink,
                loading: operationLoading
              }).filter((item1: any) => item1)
            "
            :simpTransVar="+simpTransVar"
            @add-son="handleAddSon"
            @detail="handleDetail"
            @update="handleUpdate"
            @remove="handleRemove"
          >
          </TableOperations>
        </template>
      </el-table-column>
      <template #empty>
        <slot name="empty">

        </slot>
      </template>
    </el-table>

    <pagination
      v-if="hasPage && !isTree"
      class="table-plus-pagination"
      v-show="totalComputed > 0"
      :total="totalComputed"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="handleQuery"
      :layout="pageLayout"
      :pagerCount="pagerCount"
    >
      <template #extra>
        <span :key="key" v-for="(value, key, index) in extra" class="extra">
          <span v-if="index === 0">&nbsp;</span>
          {{ key }} :{{ value }}
        </span>
      </template>
    </pagination>
  </el-card>
</template>

<script lang="ts">
export type {
  MyTableAddHandler,
  MyTableCustomEventHandler,
  MyTableExposed,
  MyTableRemoveCallback,
  MyTableRemoveHandler,
  MyTableUpdateHandler,
  TableColumnSlotProps,
  TableOperationSlotProps,
  TableRowDataOf,
  tableColumnItem
} from './types';
</script>

<script setup lang="ts" name="MyTable" generic="T extends readonly tableColumnItem[] = readonly tableColumnItem[]">
import { type Component, computed, type CSSProperties, getCurrentInstance, nextTick, onMounted, ref, useSlots, type VNode, watch } from 'vue';
import { useRoute } from 'vue-router';
import pagination from '../components/Pagination/index.vue';
import RightToolbar from '../components/RightToolbar/index.vue';
import { Delete, Download, Edit, Plus, Upload, View } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox, TableColumnCtx, TableInstance } from 'element-plus';
import TableOperations from '../components/TableOperations/index.vue';
import { deepClone, getComputedStyle, getHeight, getRemainingHeight } from '../js/utils';
import vVirtual, { VirtualScrollOptions } from '../../directive/virtualTable';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import { useListenDomChange } from '../utils/hooks';
import { useListRefresh } from '../utils/hooks/useListRefresh';
import { handleFileDownload, request } from '../js';
import FunctionAnalyzer from '../utils/FunctionAnalyzer';
import MyTableColumn from '../components/tableColumn';
import { scrollParams } from '../../directive/types';
import type {
  dataItemType,
  IsTreeConfig,
  MyTableExposed,
  MyTableRemoveCallback,
  TableColumnSlotProps,
  TableOperationSlotProps,
  TableProps,
  TableRowDataOf,
  query,
  tableColumnItem
} from './types';

// 组件级缓存，避免内存泄漏
const slotContentCache = ref(new Map());
const MAX_CACHE_SIZE = 200;

// 序号列宽度相关常量
const MIN_INDEX_WIDTH = 60; // 最小宽度
const INDEX_PADDING = 32; // 单元格 padding + td border + 安全余量
const DIGIT_WIDTH = 9; // 单个阿拉伯数字在常见字号下的像素宽度（覆盖 12-15px）

/**
 * 序号列宽度：根据当前页、当前视口内实际显示的最大序号位数动态计算
 * - 不按全局 total 算，因为虚拟滚动只渲染一小段、未滚动时不应预留 6 位数宽度
 * - 当前视口可见行数 = 优先取 _virtualScrollGetCurrentDisplayData()（虚拟模式），否则 dataListComputed.length
 * - 序号公式（与模板 L117 一致）：pageSize*(pageNum-1) + startIndex + visibleIndex + 1
 */
const computedIndexWidth = computed(() => {
  // 当前视口内实际渲染的行数（虚拟滚动只渲染可见窗口切片，非虚拟则是整页数据）
  const visibleRows = tableRef.value?.$el?._virtualScrollGetCurrentDisplayData?.();
  const visibleCount = visibleRows?.length || dataListComputed.value?.length || queryParams.value.pageSize || 1;

  // 最大可见序号 = 分页偏移 + 虚拟滚动起始偏移 + 可见行数
  const maxIndex = queryParams.value.pageSize * (queryParams.value.pageNum - 1) + startIndex.value + visibleCount;

  const digitCount = String(Math.max(maxIndex, 1)).length;
  const width = Math.max(MIN_INDEX_WIDTH, digitCount * DIGIT_WIDTH + INDEX_PADDING);

  // console.log('[IndexWidth] page=', queryParams.value.pageNum, ' visible=', visibleCount, ' maxIndex=', maxIndex, ' digits=', digitCount, ' → width=', width);
  return width;
});
// 获取 slot 的虚拟节点内容
const getSlotContent = (
  scope_data: {
    data: any;
    index: number;
    text: boolean;
    link: boolean;
    loading: boolean;
  } = {
    data: {},
    index: 0,
    text: false,
    link: false,
    loading: false
  }
) => {
  try {
    const rowData = scope_data.data as Record<string, any>;
    // 使用行数据的唯一标识作为缓存key
    const rowId = rowData?.id ?? rowData?.[props.rowKey as string] ?? String(scope_data.index);
    const cacheKey = JSON.stringify({
      rowId: scope_data.data, // 确保有唯一id
      rowIndex: scope_data.index,
      hasAddSon: typeof props.hasAddSon === 'function' ? 'func' : props.hasAddSon,
      hasDetail: typeof props.hasDetail === 'function' ? 'func' : props.hasDetail,
      hasUpdate: typeof props.hasUpdate === 'function' ? 'func' : props.hasUpdate,
      hasRemove: typeof props.hasRemove === 'function' ? 'func' : props.hasRemove
    });

    if (slotContentCache.value.has(cacheKey)) {
      return slotContentCache.value.get(cacheKey);
    }

    // LRU淘汰：超过上限时移除最早的缓存
    if (slotContentCache.value.size >= MAX_CACHE_SIZE) {
      const firstKey = slotContentCache.value.keys().next().value;
      if (firstKey !== undefined) slotContentCache.value.delete(firstKey);
    }

    // console.log(scope_data.index, 'scope_data.index');
    // const slotKeys = Object.keys(slots).filter((item) => item.indexOf('operation') > -1);
    const allSlotName = [
      'operationBefore',
      'addSon',
      'operationAfterAddSon',
      'detail',
      'operationAfterDetail',
      'update',
      'operationAfterUpdate',
      'remove',
      'operationAfter'
    ];
    const defaultButtonShowFun = {
      addSon: typeof props.hasAddSon === 'function' ? props.hasAddSon(rowData) : props.hasAddSon && proxyProps.value[`onAddSon`],
      detail: typeof props.hasDetail === 'function' ? props.hasDetail(rowData) : props.hasDetail && proxyProps.value[`onDetail`],
      update: typeof props.hasUpdate === 'function' ? props.hasUpdate(rowData) : props.hasUpdate && proxyProps.value[`onUpdate`],
      remove: typeof props.hasRemove === 'function' ? props.hasRemove(rowData) : props.hasRemove && proxyProps.value[`onRemove`]
    };
    const defaultButtonShowFunKey = Object.keys(defaultButtonShowFun);
    const sim = props.simpTransVar;
    const nowUseSim = 0;
    const vnodesArr: any[] = [];
    // console.log(allSlotName);
    for (const slotName of allSlotName) {
      const slot = slots[slotName];
      if (defaultButtonShowFunKey.includes(slotName) && defaultButtonShowFun[slotName as keyof typeof defaultButtonShowFun]) {
        // if (nowUseSim < sim) {
        //   nowUseSim++;
        //   showTableButton.value.push(slotName);
        //   // continue;
        // }
        vnodesArr.push(slotName);
        continue;
      }
      if (!slot || Object.keys(scope_data.data).length === 0) continue;

      // 调用 slot 函数获取虚拟节点
      const vnodes = slot(scope_data);

      vnodesArr.push(...vnodes);
    }
    slotContentCache.value.set(cacheKey, vnodesArr);
    // console.log(146543634, vnodes);
    return vnodesArr;
  } catch (e) {
    console.error('getSlotContent error:', e);
    return [];
  }
};

const clearSlotContentCache = () => {
  slotContentCache.value.clear();
};

const slots = useSlots();
const route = useRoute();

defineSlots<
  {
    /** 表格头部整体插槽 */
    header?: () => any;
    /** 头部自定义操作区：data 为当前操作数据，loading 为操作加载态 */
    tableOperation?: (props: { data: Record<string, any>; plain: boolean; loading: boolean }) => any;
    /** 操作列表头 */
    operationHeader?: () => any;
    /** 空数据展示 */
    empty?: () => any;
    /** 操作列按钮前置区域 */
    operationBefore?: (props: TableOperationSlotProps<T>) => any;
    addSon?: (props: TableOperationSlotProps<T>) => any;
    operationAfterAddSon?: (props: TableOperationSlotProps<T>) => any;
    detail?: (props: TableOperationSlotProps<T>) => any;
    operationAfterDetail?: (props: TableOperationSlotProps<T>) => any;
    update?: (props: TableOperationSlotProps<T>) => any;
    operationAfterUpdate?: (props: TableOperationSlotProps<T>) => any;
    remove?: (props: TableOperationSlotProps<T>) => any;
    operationAfter?: (props: TableOperationSlotProps<T>) => any;
  } & {
    /**
     * 动态列插槽：列配置未传 slot 时取 prop。
     * prop 为 string 时该映射等价于索引签名（兼容旧写法），
     * 推导出字面量时则生成具名插槽，Volar 可直接补全列名。
     */
    [K in T[number]['prop']]?: (props: TableColumnSlotProps<T>) => any;
  }
>();

//表格固定列控制显示的计算属性
//多选
const hasSelectionComputed = computed(() => {
  return props.hasSelection;
});
//index
const hasIndexComputed = computed(() => {
  return props.hasIndex && !props.isTree;
});
//操作列
const hasOperationComputed = computed(() => {
  return (
    props.hasOperation &&
    ((props.hasAddSon && proxyProps.value[`onAddSon`]) ||
      (props.hasDetail && proxyProps.value[`onDetail`]) ||
      (props.hasUpdate && proxyProps.value[`onUpdate`]) ||
      (props.hasRemove && proxyProps.value[`onRemove`]) ||
      slots['operationBefore'] ||
      slots['operationAfterAddSon'] ||
      slots['operationAfterDetail'] ||
      slots['operationAfterUpdate'] ||
      slots['operationAfter'] ||
      slots['addSon'] ||
      slots['detail'] ||
      slots['update'] ||
      slots['remove'])
  );
});
/**
 * 合计行
 */
const showSummaryFinal = computed(() => {
  return typeof props.summaryMethod == 'undefined' ? props.showSummary : true;
});
// 使用 withDefaults 定义 Props 并配置默认值
const props = withDefaults(defineProps<TableProps>(), {
  // 基础配置
  tableKey: undefined,
  showHeader: true,
  hasPage: true,
  moreButton: '更多',
  moreButtonType: 'primary',
  moreButtonTrigger: 'hover',
  virtualScrollConfig: () => ({}),
  simpTransVar: 1,
  hasTableTopPlain: true,
  isTree: false,
  downFun: undefined,
  //删除成功的状态码
  status: 0,
  //删除成功的状态码字段
  code: 'code',
  lazy: true,
  defaultExpandAll: false,
  loadFun: undefined,
  dataLoadFun: undefined,
  treeProps: () => ({ children: 'children', hasChildren: 'hasChildren' }),
  language: () => zhCn,
  hasIndex: true,
  hasSelection: false,
  hasOperation: true,
  operationWidth: undefined,
  pagerCount: undefined,
  pageLayout: undefined,
  oneOperationWidth: 70,
  hasOperationName: true,
  maxHeight: undefined,
  height: undefined,
  reserve: false,
  baseClass: '.app-main',
  authHeightExcludeClassName: () => [],
  maxWidth: true,
  sortable: true,
  sortableConfig: () => ({ ascending: 'asc', descending: 'desc' }),
  searchSortableConfig: () => ({ fieVal: 'order', fieId: 'sidx' }),
  // 顶部操作按钮（新增/批量删除/导入/导出）
  hasAdd: true,
  hasAddIcon: () => Plus,
  hasBatchRemove: true,
  hasBatchRemoveIcon: () => Delete,
  hasImport: true,
  hasImportIcon: () => Upload,
  hasExport: true,
  hasExportDisabled: () => false,
  hasExportIcon: () => Download,

  // 操作列通用配置
  hasOperationText: true,
  hasOperationLink: true,

  // 行内操作按钮（详情）
  hasDetail: '详情',
  hasDetailIcon: () => View,
  hasDetailType: () => 'primary',

  // 行内操作按钮（新增子节点）
  hasAddSon: '新增',
  hasAddSonIcon: () => Plus,
  hasAddSonType: () => 'primary',

  // 行内操作按钮（修改）
  hasUpdate: '修改',
  hasUpdateIcon: () => Edit,
  hasUpdateType: () => 'primary',

  // 行内操作按钮（删除）
  hasRemove: '删除',
  hasRemoveIcon: () => Delete,
  hasRemoveDisable: () => false,
  hasRemoveType: () => 'danger',
  hasBatchRemoveType: () => 'danger',
  align: 'left',
  operationAlign: 'center',
  hasIndexFixed: false,
  operationFixed: 'right',
  // 表格核心配置
  tableColumn: undefined, // 注：原代码中为 required: true，此处需保留 undefined（TS 会强制校验必填）
  queryParam: undefined,

  // 弹窗提示配置
  removeMessage: '您确定删除该数据吗? 警告:该操作不可逆,请慎重操作',
  removeType: 'warning',
  removeMessageTitle: '警告',
  exportMessage: '是否确认导出数据?',
  exportType: 'warning',
  exportMessageTitle: '提示',

  // 数据源配置
  dataList: undefined,
  dataListFun: undefined,
  dataConfig: () => ({ rows: 'rows', total: 'total', extra: 'extra' }),
  total: 0,

  // 表格样式与交互配置
  highlightCurrentRow: false,
  currentRowKey: '',
  rowClassName: '',
  rowStyle: () => ({}),
  cellClassName: '',
  cellStyle: () => ({}),
  headerRowClassName: '',
  headerRowStyle: () => ({}),
  headerCellClassName: '',
  headerCellStyle: () => ({}),
  rowKey: 'id',
  emptyText: '没有数据',

  // 提示配置
  duration: 1500,
  message: '操作成功',
  defaultBlock: '-'
});
//表格实例
const tableRef = ref<TableInstance>();
const heightInner = ref(500);
const maxHeightInner = ref(0);

const totalInner = ref<number>(0);
const dataListInner = ref<dataItemType[]>([]);
const totalComputed = computed({
  get: () => {
    return props.total || totalInner.value;
  },
  set: (val: number) => {
    totalInner.value = val;
  }
});
const startIndex = ref(0); // 当前渲染的起始索引（虚拟滚动中由 onScroll 更新）
// 获取真实索引：虚拟滚动时需加上 startIndex 偏移量
const getRealIndex = (visibleIndex: number) => startIndex.value + visibleIndex + 1;
const finalVirtualScrollConfig = computed<VirtualScrollOptions>(() => {
  const config = props.virtualScrollConfig;
  const onScroll = config.onScroll;
  delete config.onScroll;
  return {
    // isVirtual: true, // 启用虚拟滚动
    count: 20, // 可视区域显示20行（固定值）
    bufferSize: 10, // 缓冲区5行
    rowHeight: 40, // 默认行高40px
    onScroll: (info: scrollParams) => {
      startIndex.value = info.startIndex;
      onScroll?.(info);
    },
    maxLength: 100,
    isDebug: false,
    ...config
  };
});
const extra = ref();

const dataListComputed = computed({
  get: () => {
    const val = props.dataList || dataListInner.value;
    props.dataList &&
      props.dataList.length > 0 &&
      tableRef.value.$el?._virtualScrollUpdateData?.(
        val,
        finalVirtualScrollConfig.value.isVirtual ?? val.length > finalVirtualScrollConfig.value.maxLength!
      );
    return val;
  },
  set: (val) => {
    // console.log(tableRef.value.$el._virtualScrollUpdateData);
    tableRef.value.$el?._virtualScrollUpdateData?.(
      val,
      finalVirtualScrollConfig.value.isVirtual ?? val.length > finalVirtualScrollConfig.value.maxLength!
    );
    dataListInner.value = val;
  }
});
watch(
  () => props.dataList,
  () => {
    nextTick(() => {
      dataListComputed.value = props.dataList || [];
    });
  },
  {
    immediate: true
  }
);
const proxyProps = ref<{
  [key: string]: boolean;
}>({
  onAdd: false,
  onUpdate: false,
  onDetail: false,
  onRemove: false,
  onAddSon: false,
  onDataLoadCompleted: false,
  'onUpdate:showSearch': false
});
const proxyPropsParamsInfo = ref<{
  [key: string]: boolean;
}>({
  onAdd: false,
  onUpdate: false,
  onDetail: false,
  onRemove: false,
  onAddSon: false,
  onDataLoadCompleted: false,
  'onUpdate:showSearch': false
});

onMounted(() => {
  needAutoHeight.value = true;
  const internal = getCurrentInstance();
  const onEmit = (internal?.vnode.props || {}) as Record<string, any>;
  // console.log(2);
  for (const emit in onEmit) {
    proxyProps.value[emit] = typeof onEmit[emit] === 'function';
    if (proxyProps.value[emit]) {
      const funInfo = FunctionAnalyzer.analyzeParameters(onEmit[emit]);
      // console.log(funInfo.parameters.find((item) => item.name === 'cb' || item.name === 'callback'));
      if (funInfo.parameterCount > 0 && funInfo.parameters.find((item: { name: string }) => item.name === 'cb' || item.name === 'callback')) {
        proxyPropsParamsInfo.value[emit] = true;
      }
    }
  }
  // 事件处理器会被归一化为 onXxx
  // hasUpdateListener.value = typeof props.onUpdate === 'function'
  nextTick(() => {
    heightChange();
  });
});
onUnmounted(() => {
  // 清理所有资源
  needAutoHeight.value = false;

  // 移除事件监听器
  if (isResizeListenerAdded.value) {
    window.removeEventListener('resize', handleResize);
    isResizeListenerAdded.value = false;
  }

  // 清除定时器
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }

  // 清理slot内容缓存
  clearSlotContentCache();

  // 清理DOM监听器（如果listenDoc有cleanup方法）
  if (listenDoc && typeof listenDoc.cleanup === 'function') {
    listenDoc.cleanup();
  }
});

onDeactivated(() => {
  needAutoHeight.value = false;

  // 移除事件监听器
  if (isResizeListenerAdded.value) {
    window.removeEventListener('resize', handleResize);
    isResizeListenerAdded.value = false;
  }

  // 清除定时器
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }

  // 清理slot内容缓存
  clearSlotContentCache();
});

onActivated(() => {
  needAutoHeight.value = true;
  isInitComputedHeight.value = true;
  heightChange();
});

const operationWidthComputed = computed(() => {
  let width = props.operationWidth ?? 100;
  if ((props.simpTransVar as number) > 0) {
    return props.operationWidth || props.oneOperationWidth * (Number(props.simpTransVar) + 1) + 20;
  }
  if (typeof props.operationWidth === 'undefined') {
    let i = 0;
    for (const proxyProp of ['onAddSon', 'onUpdate', 'onRemove', 'onDetail']) {
      if (proxyProps.value[proxyProp]) {
        width += props.oneOperationWidth;
        i++;
      }
    }
    if (i === 0) {
      width = 70;
    } else if (i >= 1) {
      width -= 80;
    }
  }
  return width;
});
let timer: NodeJS.Timeout | null = null;
const listenDoc = useListenDomChange((mutationList: MutationRecord[]) => {
  heightChange();
});
const getOperationLabel = (
  hasXXX: typeof props.hasDetail,
  scope: {
    row: any;
  },
  defaultLabel: string
) => {
  const hasOperationName = props.hasOperationName;
  if (typeof hasXXX === 'boolean') {
    return defaultLabel;
  }

  if (typeof hasXXX === 'function') {
    if (!hasOperationName) return '';

    const result = hasXXX(scope.row);
    return typeof result === 'boolean' ? defaultLabel : result;
  }

  return hasXXX ?? defaultLabel;
};

const needAutoHeight = ref(true);
const handleResize = () => {
  heightChange();
};

// 确保事件监听器正确管理
const isResizeListenerAdded = ref(false);

watch(
  () => needAutoHeight.value,
  (newVal) => {
    if (newVal && !isResizeListenerAdded.value) {
      window.addEventListener('resize', handleResize);
      isResizeListenerAdded.value = true;
    } else if (!newVal && isResizeListenerAdded.value) {
      window.removeEventListener('resize', handleResize);
      isResizeListenerAdded.value = false;
    }
  },
  {
    immediate: true
  }
);

let idleId: number | null = null;
let rafId: number | null = null;
const hasIdleCallback = 'requestIdleCallback' in window;
const heightChange = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }

  const zoom = getZoomPercent();
  const url = props.baseClass;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const key = `${zoom}${url}${width}${height}${totalComputed.value > 0}`; //md5Hash();
  const oldheight = Number(localStorage.getItem(key));
  if (oldheight > 0) {
    heightInner.value = oldheight;
    maxHeightInner.value = oldheight;
    // console.log('使用上次计算结果', heightInner.value);
    // return;
  }
  const executeAutoHeight = () => {
    autoHeight(key);
  };
  if (rafId) cancelAnimationFrame(rafId);
  if (idleId) cancelIdleCallback(idleId);
  // 使用 rAF 确保在下一帧执行
  rafId = requestAnimationFrame(() => {
    rafId = null;

    if (hasIdleCallback) {
      // 支持 rIC，使用空闲时间执行
      idleId = requestIdleCallback(
        (deadline) => {
          idleId = null;
          if (deadline.timeRemaining() > 0) {
            executeAutoHeight();
          } else {
            // 没有空闲时间，延迟到下一帧
            timer = setTimeout(executeAutoHeight, 16);
          }
        },
        { timeout: 1000 }
      );
    } else {
      // 不支持 rIC，降级到 setTimeout
      timer = setTimeout(executeAutoHeight, 50);
    }
  });
};
const getZoomPercent = () => {
  return Math.round(window.devicePixelRatio * 100);
};
const autoHeight = (key: string) => {
  // return;
  // console.log('表格大小改变', needAutoHeight.value, isHeightCalculating.value, Date.now());

  if (!needAutoHeight.value) return;

  nextTick(() => {
    const baseClass = props.baseClass;
    if (props.baseClass && typeof props.height == 'undefined' && typeof props.maxHeight === 'undefined') {
      try {
        // console.log('重建dom', props.baseClass, new Date().getTime());
        const tableHeaderHeight = getHeight(`${baseClass} .el-card__header`); //+ getHeight('.el-table__header-wrapper');
        const pageHeight = getHeight(`${baseClass} .pagination-container`);
        const { paddingTop: bodyPaddingTop = '0', paddingBottom: bodyPaddingBottom = '0' } = getComputedStyle(
          `${baseClass} .table-plus .el-card__body`
        ) as CSSStyleDeclaration;
        const { borderTopWidth = '0', borderBottomWidth = '0' } = getComputedStyle(
          `${baseClass} .table-plus .el-card__header`
        ) as CSSStyleDeclaration;
        const { height = 0, dom } = getRemainingHeight(baseClass, ['.table-plus', ...(props.authHeightExcludeClassName || [])]);
        heightInner.value =
          height -
          (tableHeaderHeight || 2) -
          pageHeight -
          parseFloat(bodyPaddingBottom || '0') -
          parseFloat(bodyPaddingTop || '0') -
          parseFloat(borderTopWidth || '0') -
          parseFloat(borderBottomWidth || '0');
        maxHeightInner.value = heightInner.value;

        if (heightInner.value > 0) {
          try {
            localStorage.setItem(key, String(heightInner.value));
          } catch (e) {
            console.warn('localStorage.setItem failed:', e);
          }
        }

        // console.log('缓存本次计算结果', key, heightInner.value, dom, height);
        if (isInitComputedHeight.value) {
          isInitComputedHeight.value = false;
          dom.forEach((item) => {
            listenDoc.listen(item);
          });
          if (props.hasPage) listenDoc.listen(`${baseClass} .pagination-container`);
        }

        // listenDoc.listen('.el-table__header-wrapper');
      } catch (e) {
        console.error('autoHeight error:', e);
      }
    }
  });
};
const isInitComputedHeight = ref(true);

const tableColumn = ref<tableColumnItem[]>([]);

const tableColumnFinal = computed({
  get() {
    if (tableColumn.value.length === 0) {
      // eslint-disable-next-line vue/no-side-effects-in-computed-properties
      tableColumn.value = deepClone(props.tableColumn as tableColumnItem[])
        // .filter((item: { isTable: any }) => item.isTable || typeof item.isTable === 'undefined')
        .map((item: tableColumnItem, index: number) => {
          return computedTableColumn(item, index);
        })
        .filter((s: tableColumnItem): s is tableColumnItem => !!s);
    }
    return tableColumn.value;
  },
  set(data) {
    tableColumn.value = [...data];
  }
});
//需要隐藏的表格列
const canHiddenColumns = computed({
  get() {
    return tableColumnFinal.value
      .map((item: { prop: any; label: any; visible: any; hidden: any; width: any; maxWidth: any }, index: number) => {
        return {
          key: item.prop,
          label: item.label,
          visible: item.visible ?? true,
          hidden: item.hidden,
          index: index,
          maxWidth: item.width ? false : (item.maxWidth ?? props.maxWidth)
        };
      })
      .filter((item: { hidden: any }) => item.hidden);
  },
  set(data) {
    data.forEach((item: { index: number; visible: boolean | undefined }) => {
      tableColumn.value[item.index].visible = item.visible;
    });
  }
});
const mergeColumns = computed(() => tableColumnFinal.value.filter((item) => item.merge).map((item) => item.prop));
const spanMethod = computed<NonNullable<TableProps['spanMethod']>>(() => props.spanMethod || spanMethodInner);
const spanMethodInner = ({
  row,
  column,
  rowIndex,
  columnIndex
}: {
  row: any;
  column: TableColumnCtx<any>;
  rowIndex: number;
  columnIndex: number;
}): number[] | { rowspan: number; colspan: number } => {
  const data = dataListComputed.value;
  const property = column.property;

  // 只处理配置中需要合并的列
  if (!mergeColumns.value.includes(property)) {
    return { rowspan: 1, colspan: 1 };
  }

  // 检查当前行是否是该组的起始行
  const isFirstRow = rowIndex === 0 || JSON.stringify(data[rowIndex][property]) !== JSON.stringify(data[rowIndex - 1][property]);

  if (isFirstRow) {
    // 计算相同值的连续行数
    let rowspan = 1;
    for (let i = rowIndex + 1; i < data.length; i++) {
      if (JSON.stringify(data[i][property]) === JSON.stringify(data[rowIndex][property])) {
        rowspan++;
      } else {
        break;
      }
    }
    return {
      rowspan: rowspan,
      colspan: 1
    };
  } else {
    // 非起始行，隐藏单元格
    return {
      rowspan: 0,
      colspan: 0
    };
  }
};
const computedTableColumn = (item: tableColumnItem, index: number) => {
  if (!(item.isTable || typeof item.isTable === 'undefined')) {
    return;
  }
  if (props.isTree && index === 0 && !props.hasSelection) {
    item.align = 'left';
  }
  item.visible = item.visible ?? true;
  item.sortable = item.sort ?? item.sortable ?? false;
  if (typeof item.sortable === 'string' && props.sortable) {
    item.sortable = true;
  }
  if ((item.list || []).length > 0) {
    item.sortable = false;
    item.list = item.list
      .map((item, index) => {
        return computedTableColumn(item, index);
      })
      .filter((item) => item);
    return item;
  }
  if (typeof item.sortable === 'boolean' && !props.sortable) {
    item.sortable = 'custom';
  }
  if (item.sortable) {
    item.sortProp = item.sortProp ?? item.prop;
    sortProp.value[item.prop] = item.sortProp;
  }
  if (slots[item.prop]) {
    item.slot = item.prop;
  }
  item.selectable = item.selectable ?? true;
  item.maxWidth = item.width ? false : (item.maxWidth ?? props.maxWidth);
  item.unit = item.unit ?? '';
  // item.fun =
  //   item.fun ??
  //   ((
  //     row: dataItemType,
  //     prop: string,
  //     other?: {
  //       index?: number;
  //       tableColumnFinal?: tableColumnItem[];
  //       searchValue?: { [key: string]: any };
  //       [key: string]: any;
  //     }
  //   ) => {
  //     let propss = [prop];
  //     if (prop.indexOf('.') > -1) {
  //       propss = prop.split('.');
  //     }
  //     let lscontent = row[propss[0]];
  //
  //     for (let i = 1; i < propss.length; i++) {
  //       const item1 = propss[i];
  //       lscontent = lscontent?.[item1];
  //     }
  //     const content = String(
  //       typeof lscontent == 'number'
  //         ? (lscontent as number).toFixed(item.decimalPlaces || 0 || Number((String(lscontent).split('.')[1] || '').length || 0))
  //         : lscontent || props.defaultBlock
  //     );
  //     const unit = typeof item.unit == 'string' ? item.unit : ((item.unit && item.unit(row, prop, other)) ?? '');
  //     return content != props.defaultBlock ? content + unit : content;
  //   });
  return item;
};
// const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const loading = ref<boolean>(true);
const showSearchInner = ref(true);
const showSearch = computed({
  get() {
    return showSearchInner.value;
  },
  set(value) {
    showSearchInner.value = value;
    if (proxyProps.value[`onUpdate:showSearch`]) emits('update:showSearch', showSearchInner.value);
  }
});

const queryParams = ref<query>({ pageSize: 10, pageNum: 1, ...props.queryParam });
watch(
  () => props.queryParam,
  () => {
    queryParams.value = { ...queryParams.value, ...props.queryParam };
  },
  {
    deep: true,
    immediate: true
  }
);
// ======================== 新增：Emit 相关核心类型定义 ========================
// 1. 表格行数据类型：由列配置的 prop 推导，索引签名兜底兼容动态字段
type TableRowData = TableRowDataOf<T>;

// 2. 表格查询参数类型（与 queryParams 结构对齐，含分页信息）
type TableQueryParams = query; // 复用组件内已定义的 query 类型

// 3. 导出操作的回调函数类型（用于控制导出加载状态）
type ExportCallback = (
  url?: string,
  params?: {
    [key: string]: any;
  },
  fileName?: string,
  methods?: 'get' | 'post'
) => void;

// 4. 删除操作的回调函数类型（用于控制删除结果和加载状态）
type RemoveCallback = MyTableRemoveCallback;

// 7. 所有 Emit 事件接口（覆盖组件所有触发场景）
interface MyTableEmits {
  /**
   * 表格查询事件（分页切换、条件搜索时触发）
   * @param eventName 事件名：固定为 'query'
   * @param params 查询参数（含分页信息）
   */
  (eventName: 'query', params: TableQueryParams): void;

  /**
   * 新增按钮点击事件
   * @param eventName 事件名：固定为 'add'
   * @param row 新增时固定为 undefined（与实际 emits('add', undefined, cb) 对齐）
   * @param callback
   */
  (eventName: 'add', row?: TableRowData | undefined, callback?: RemoveCallback): void;

  /**
   * 行内修改按钮点击事件
   * @param eventName 事件名：固定为 'update'
   * @param row 当前行数据
   * @param callback
   */
  (eventName: 'update', row: TableRowData, callback?: RemoveCallback): void;

  /**
   * 行内详情按钮点击事件
   * @param eventName 事件名：固定为 'detail'
   * @param row 当前行数据
   * @param callback
   */
  (eventName: 'detail', row: TableRowData, callback?: RemoveCallback): void;

  /**
   * 行内删除按钮点击事件
   * @param eventName 事件名：固定为 'remove'
   * @param row 当前行数据
   * @param callback 删除结果回调（控制加载状态和提示）
   */
  (eventName: 'remove', row: TableRowData, callback: RemoveCallback): void;

  /**
   * 搜索区域显示/隐藏切换事件
   * @param eventName 事件名：固定为 'update:showSearch'
   * @param visible 搜索区域显示状态（true 显示，false 隐藏）
   */
  (eventName: 'update:showSearch', visible: boolean): void;

  /**
   * 批量删除按钮点击事件
   * @param eventName 事件名：固定为 'batch-remove'
   * @param selectedRows 选中的行数据列表（从 multipleSelection 提取）
   * @param callback
   */
  (eventName: 'batch-remove', selectedRows: TableRowData[], callback: RemoveCallback): void;

  /**
   * 导入按钮点击事件
   * @param eventName 事件名：固定为 'import'
   * @param callback
   */
  (eventName: 'import', callback?: RemoveCallback): void;

  /**
   * 导出按钮点击事件（含选中行筛选）
   * @param eventName 事件名：固定为 'export'
   * @param exportData 导出参数（含查询条件和选中行）
   * @param callback 导出完成回调（控制加载状态）
   */
  (
    eventName: 'export',
    exportData: {
      [key: string]: any; // 扩展字段（如查询条件）
      multipleSelection: TableRowData[]; // 选中的行数据（用于批量导出）
    },
    callback: ExportCallback
  ): void;

  /**
   * 数据加载完成事件（通过 dataListFun 加载数据后触发）
   * @param eventName 事件名：固定为 'dataLoadCompleted'
   * @param datas 加载完成的数据列表
   * @param total 数据总数（用于分页）
   */
  (eventName: 'dataLoadCompleted', datas: TableRowData[], total: number): void;

  /**
   * 树形表格展开/折叠事件
   * @param eventName 事件名：固定为 'expand-change'
   * @param row 被展开/折叠的行数据
   * @param expanded 展开状态（布尔值或展开的子行列表）
   */
  (eventName: 'expand-change', row: TableRowData, expanded: boolean | TableRowData[]): void;

  /**
   * 行内新增子节点按钮点击事件（树形表格专用）
   * @param eventName 事件名：固定为 'add-son'
   * @param parentRow 父行数据（新增子节点的上级）
   * @param callback
   */
  (eventName: 'add-son', parentRow: TableRowData, callback?: RemoveCallback): void;

  /**
   * 行选择状态改变
   * @param eventName 事件名：固定为 'current-change'
   * @param val 被选中的行数据
   */
  (eventName: 'current-change', val: TableRowData): void;

  /**
   * 行内自定义按钮点击事件
   * @param eventName 事件名：固定为 'custom-event'
   * @param row 当前行数据
   * @param callback 删除结果回调（控制加载状态和提示）
   */
  (
    eventName: 'custom-event',
    row: {
      eventName: string;
      data: TableRowData;
    },
    callback: RemoveCallback
  ): void;

  /**
   * 单元格点击事件
   * @param eventName 事件名：固定为 'cell-click'
   * @param val 单元格数据（可能是 row, column, cell, event 的复合对象或单参数）
   */
  (eventName: 'cell-click', row: any, column: any, cell: any, event: Event): void;

  /**
   * 单元格双击事件
   * @param eventName 事件名：固定为 'cell-dblclick'
   * @param row 行数据
   * @param column 列数据
   * @param cell 单元格DOM元素
   * @param event 原生事件对象
   */
  (eventName: 'cell-dblclick', row: any, column: any, cell: any, event: Event): void;

  /**
   * 单元格右键点击事件
   * @param eventName 事件名：固定为 'cell-contextmenu'
   * @param row 行数据
   * @param column 列数据
   * @param cell 单元格DOM元素
   * @param event 原生事件对象
   */
  (eventName: 'cell-contextmenu', row: any, column: any, cell: any, event: Event): void;

  /**
   * 行点击事件
   * @param eventName 事件名：固定为 'row-click'
   * @param row 行数据
   * @param column 列数据
   * @param event 原生事件对象
   */
  (eventName: 'row-click', row: any, column: any, event: Event): void;

  /**
   * 行右键点击事件
   * @param eventName 事件名：固定为 'row-contextmenu'
   * @param row 行数据
   * @param column 列数据
   * @param event 原生事件对象
   */
  (eventName: 'row-contextmenu', row: any, column: any, event: Event): void;

  /**
   * 行双击事件
   * @param eventName 事件名：固定为 'row-dblclick'
   * @param row 行数据
   * @param column 列数据
   * @param event 原生事件对象
   */
  (eventName: 'row-dblclick', row: any, column: any, event: Event): void;

  /**
   * 表头点击事件
   * @param eventName 事件名：固定为 'header-click'
   * @param column 列数据
   * @param event 原生事件对象
   */
  (eventName: 'header-click', column: any, event: Event): void;

  /**
   * 表头右键点击事件
   * @param eventName 事件名：固定为 'header-contextmenu'
   * @param column 列数据
   * @param event 原生事件对象
   */
  (eventName: 'header-contextmenu', column: any, event: Event): void;
}

// ========================================================================
const emits = defineEmits<MyTableEmits>();

watch(
  () => props.dataList,
  () => {
    loading.value = false;
  },
  {
    deep: true,
    immediate: true
  }
);
const startQuery = () => {
  loading.value = true;
};
//树形表格存储原始数据
const originalData = ref<any[]>([]);
//树形表格存储子数据
const dataChildrenListMap = ref<{ [key: string]: any[] }>({});
//树形表格存储展开子数据
const dataExpandMap = ref<{ [key: string]: { row: any; treeNode: any; resolve: any } }>({});
const treeConfig = ref<IsTreeConfig>(undefined);
//多选事件
const selectable = (row: tableColumnItem) => row.selectable;
//多选数据
const multipleSelection = ref<any[]>([]);
//多选
const toggleSelection = (rows?: tableColumnItem[], ignoreSelectable?: boolean) => {
  if (rows) {
    rows.forEach((row) => {
      tableRef.value?.toggleRowSelection(row, undefined, ignoreSelectable);
    });
  } else {
    tableRef.value?.clearSelection();
  }
};
//多选
const handleSelectionChange = (val: tableColumnItem[]) => {
  // console.log(val);
  multipleSelection.value = val;
};
//行展开
const tableRowStatusChange = (row: any, expandedRows: any[] | boolean): void => {
  // console.log(expandedRows, '行展开');
  if (proxyProps.value['onExpandChange']) emits('expand-change', row, expandedRows);
  else if (!expandedRows) {
    delete dataExpandMap.value[String(row[treeConfig.value.id])];
  }
};
const handleCurrentChange = (val: any) => {
  if (proxyProps.value['onCurrentChange']) emits('current-change', val);
};
// 单元格事件
const handleCellClick = (row: any, column: any, cell: any, event: Event) => {
  if (proxyProps.value['onCellClick']) emits('cell-click', row, column, cell, event);
};

const handleCellDblclick = (row: any, column: any, cell: any, event: Event) => {
  if (proxyProps.value['onCellDblclick']) emits('cell-dblclick', row, column, cell, event);
};

const handleCellContextmenu = (row: any, column: any, cell: any, event: Event) => {
  if (proxyProps.value['onCellContextmenu']) emits('cell-contextmenu', row, column, cell, event);
};

// 行事件
const handleRowClick = (row: any, column: any, event: Event) => {
  if (proxyProps.value['onRowClick']) emits('row-click', row, column, event);
};

const handleRowContextmenu = (row: any, column: any, event: Event) => {
  if (proxyProps.value['onRowContextmenu']) emits('row-contextmenu', row, column, event);
};

const handleRowDblclick = (row: any, column: any, event: Event) => {
  if (proxyProps.value['onRowDblclick']) emits('row-dblclick', row, column, event);
};

// 表头事件
const handleHeaderClick = (column: any, event: Event) => {
  if (proxyProps.value['onHeaderClick']) emits('header-click', column, event);
};

const handleHeaderContextmenu = (column: any, event: Event) => {
  if (proxyProps.value['onHeaderContextmenu']) emits('header-contextmenu', column, event);
};
const setCurrentRow = (val?: any) => {
  tableRef.value?.setCurrentRow(val);
};
const setCurrentRowIndex = (index: number) => {
  setCurrentRow(dataListComputed.value[index]);
  tableRef.value.$el?._virtualScrollToRow(index);
};

//排序
const onSort = (data: { column: TableColumnCtx; prop: string; order: 'descending' | 'ascending' | undefined }): void => {
  if (typeof data.order !== 'undefined') {
    sortPropData.value[data.prop] = props.sortableConfig[data.order];
  } else {
    delete sortPropData.value[data.prop];
  }
  if (dataListComputed.value.length > 0) handleQuery();
};
//排序参数键名对照
const sortProp = ref<{ [key: string]: any }>({});
//排序数据
const sortPropData = ref<{ [key: string]: any }>({});
const sortPropDataComputed = computed(() => {
  const queryParam = {
    [props.searchSortableConfig.fieId]: '',
    [props.searchSortableConfig.fieVal]: ''
  };
  for (const sortPropDatum in sortPropData.value) {
    if (typeof sortPropData.value[sortPropDatum] == 'undefined') continue;
    queryParam[props.searchSortableConfig.fieId] += ',' + sortProp.value[sortPropDatum];
    queryParam[props.searchSortableConfig.fieVal] += ',' + sortPropData.value[sortPropDatum];
  }
  if (queryParam[props.searchSortableConfig.fieId].length > 0) {
    queryParam[props.searchSortableConfig.fieId] = queryParam[props.searchSortableConfig.fieId].slice(1);
    queryParam[props.searchSortableConfig.fieVal] = queryParam[props.searchSortableConfig.fieVal].slice(1);
  }
  return queryParam;
});
// 树结构懒加载
const loadFunComputed = computed(() => {
  return getChildrenList;
});
/** 获取子菜单列表 */
const getChildrenList = async (row: any, treeNode: unknown, resolve: (data: any[]) => void) => {
  let result: { data: any[] } = { data: [] };
  if (props.loadFun) result = await handleQuery({ row, source: 'inner' }, false, 'inner');
  dataExpandMap.value[String(row[treeConfig.value.id])] = { row, treeNode, resolve };
  //需要设置默认显示子级
  const needSetDefaultHasChildren = props.needSetDefaultHasChildren;
  //不需要设置默认显示子级
  const notNeedSetDefaultHasChildren = props.notNeedSetDefaultHasChildren;
  const children =
    dataChildrenListMap.value[String(row[treeConfig.value.id])] ||
    result.data.map((item) => {
      item[props.treeProps.hasChildren] =
        item[props.treeProps.hasChildren] ?? notNeedSetDefaultHasChildren?.(item) ?? needSetDefaultHasChildren?.(item) ?? true;
      return item;
    }) ||
    [];

  resolve(children);
};
/** 刷新展开的菜单数据 */
const refreshLoadTree = (parentId: string | number) => {
  if (dataExpandMap.value[String(parentId)]) {
    const { row, treeNode, resolve } = dataExpandMap.value[String(parentId)];
    if (row) {
      loadFunComputed.value(row, treeNode, resolve);
      if (row[treeConfig.value.parentId] && dataExpandMap.value[String(row[treeConfig.value.parentId])]) {
        const grandpaMenu = dataExpandMap.value[String(row[treeConfig.value.parentId])];
        loadFunComputed.value(grandpaMenu.row, grandpaMenu.treeNode, grandpaMenu.resolve);
      }
    }
  }
};
/** 重新加载所有已展开的菜单的数据 */
const refreshAllExpandMenuData = () => {
  for (const dataId in dataExpandMap.value) {
    // console.log(dataId, 'refreshAllExpandMenuData', dataExpandMap.value);
    refreshLoadTree(String(dataId));
  }
};
const handleQuery = (queryParam: Record<string, any> = { ...queryParams.value }, isFirst: boolean = false, source: 'inner' | 'outer' = 'outer') => {
  return new Promise<{ data: any[] }>((resolve, reject) => {
    loading.value = true;
    if (typeof queryParam == 'undefined') {
      queryParam = { ...queryParams.value };
    }
    queryParam = { ...queryParams.value, ...queryParam, ...sortPropDataComputed.value };
    if (typeof isFirst === 'boolean' && isFirst) {
      queryParam.pageNum = 1;
    }
    if (source !== 'inner') queryParams.value = { ...queryParam, ...sortPropDataComputed.value } as query;
    // console.log(1);
    // queryParam = { ...queryParam, ...sortPropDataComputed.value };
    if (!props.dataListFun) {
      emits('query', queryParam as query);
    } else {
      let loadData: any = props.dataListFun;
      if (source === 'inner') {
        loadData = props.loadFun;
        if (!loadData) {
          resolve({ data: [] });
          return;
        }
      }
      loadData(queryParam, async (res: any, ...obj: any[]) => {
        try {
          if (res instanceof Promise) {
            res = await (res as Promise<any>);
          } else if (typeof res == 'string' && props.dataLoadFun) {
            const query = {
              url: res,
              method: obj[1] ?? 'GET',
              params: obj[0],
              data: obj[0]
            };
            if (query.method.toLowerCase() === 'get') {
              delete query.data;
            } else {
              delete query.params;
            }

            try {
              res = await props.dataLoadFun(query);
            } catch (err) {
              res = {
                [props.dataConfig.rows]: [],
                [props.dataConfig.total]: 0,
                [props.dataConfig.extra]: {}
              };
            }
            //console.log(res, query);
          } else {
            res = {
              [props.dataConfig.rows]: res,
              [props.dataConfig.total]: obj[0],
              [props.dataConfig.extra]: obj[1]
            };
          }
          // console.log(res);
          const datas = res[props.dataConfig.rows];
          const extras = res[props.dataConfig.extra];
          if (source === 'inner') {
            resolve({
              data: datas
            });
            return;
          }
          let treeDatas = [];
          const isTree = props.isTree;
          if (isTree) {
            originalData.value = datas;
          }

          if (typeof isTree === 'boolean' && isTree) {
            treeConfig.value = {
              id: 'id',
              parentId: 'parentId',
              children: 'children',
              firstParentId: '0'
            };
          } else if (isTree as IsTreeConfig) {
            treeConfig.value = isTree as IsTreeConfig;
          }
          if (treeConfig.value) {
            const tempMap: { [key: string]: any } = {};
            // 存储 父菜单:子菜单列表
            for (const dataItem of datas) {
              const parentId = String(dataItem[treeConfig.value.parentId]);
              if (!tempMap[parentId]) {
                tempMap[parentId] = [];
              }
              tempMap[parentId].push(dataItem);
            }
            // 设置有没有子菜单

            for (const dataItem of datas) {
              if (props.lazy) {
                //需要设置默认显示子级
                const needSetDefaultHasChildren = props.needSetDefaultHasChildren;
                //不需要设置默认显示子级
                const notNeedSetDefaultHasChildren = props.notNeedSetDefaultHasChildren;
                dataItem[props.treeProps.hasChildren] =
                  dataItem[props.treeProps.hasChildren] ??
                  notNeedSetDefaultHasChildren?.(dataItem) ??
                  needSetDefaultHasChildren?.(dataItem) ??
                  tempMap[dataItem[treeConfig.value.id]]?.length > 0 ??
                  true;
              } else {
                dataItem[props.treeProps.hasChildren] = tempMap[dataItem[treeConfig.value.id]]?.length > 0;
              }
            }
            dataChildrenListMap.value = tempMap;
            treeDatas = tempMap[treeConfig.value.firstParentId] || [];
            if (proxyProps.value['onDataLoadCompleted']) emits('dataLoadCompleted', treeDatas as TableRowData[], 0);
            dataListComputed.value = treeDatas;
            totalComputed.value = 0;
            if (treeDatas.length == 0) {
              dataExpandMap.value = {};
            }
            refreshAllExpandMenuData();
            return;
          }

          // console.log(datas);
          const total = props.hasPage ? res[props.dataConfig.total] : 0;
          dataListComputed.value = datas;
          if (proxyProps.value['onDataLoadCompleted']) emits('dataLoadCompleted', dataListComputed.value as TableRowData[], total as number);
          totalComputed.value = total;
          extra.value = extras;
        } catch (e) {
        } finally {
          loading.value = false;
        }
      });
    }
    setCurrentRow();
  });
};
// 列表页 keep-alive 重新激活时，按激活时的路由 name 检查脏标记并刷新表格
useListRefresh(
  () => String(route.name ?? ''),
  () => {
    handleQuery(undefined, false);
  }
);
const handleAdd = () => {
  if (proxyPropsParamsInfo.value['onAdd']) {
    operationLoading.value = true;
    emits('add', undefined, () => {
      operationLoading.value = false;
    });
  } else {
    emits('add');
  }
};
const handleImport = () => {
  if (proxyPropsParamsInfo.value['onImport']) {
    operationLoading.value = true;
    emits('import', () => {
      operationLoading.value = false;
    });
  } else {
    emits('import');
  }
};
const operationData = computed(() => {
  return {
    ...queryParams.value,
    multipleSelection: multipleSelection.value
  };
});
const downloadInnerFun = (url: string | URL, params = {}) => {
  request('GET', url, params, true).then((res) => {
    handleFileDownload(res);
  });
};
const downloadFun = computed(() => {
  return props.downFun ?? downloadInnerFun;
});
const handleExport = () => {
  const data = {
    ...queryParams.value,
    multipleSelection: multipleSelection.value
  };
  const cb = (url: any, params = {}, fileName: string | undefined = undefined, methods: 'get' | 'post' = 'get') => {
    if (typeof url !== 'undefined') {
      if (url == false) {
        operationLoading.value = false;
        return;
      }
      downloadFun.value(url, params, fileName, methods).finally(() => {
        operationLoading.value = false;
      });
    } else operationLoading.value = false;
  };
  operationLoading.value = true;
  if (typeof props.exportMessage === 'boolean' && !props.exportMessage) {
    emits('export', data, cb);
  } else {
    ElMessageBox.confirm(props.exportMessage as string, props.exportType, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      title: props.exportMessageTitle,
      type: props.exportType
    })
      .then(() => {
        emits('export', data, cb);
      })
      .catch(() => {
        operationLoading.value = false;
      });
  }
};

const handleUpdate = (row: TableRowData) => {
  if (proxyPropsParamsInfo.value['onUpdate']) {
    operationLoading.value = true;
    emits('update', row, () => {
      operationLoading.value = false;
    });
  } else {
    emits('update', row);
  }
};
const operationLoading = ref(false);
const removeCallback = async (flag: string | boolean | Promise<any> = true, ...obj: any[]) => {
  if (flag instanceof Promise) {
    try {
      const res = await (flag as Promise<any>);
      flag = res[props.code] == props.status;
    } catch (e) {
      flag = false;
    }
  } else if (typeof flag == 'string' && props.dataLoadFun) {
    try {
      const query = {
        url: flag,
        method: obj[1] ?? 'POST',
        params: obj[0],
        data: obj[0]
      };
      if (query.method.toLowerCase() === 'get') {
        delete query.data;
      } else {
        delete query.params;
      }
      const res = await props.dataLoadFun(query);
      flag = res[props.code] == props.status;
    } catch (e) {
      flag = false;
    }
  }
  if (flag) {
    ElMessage({
      message: props.message,
      grouping: true,
      duration: props.duration,
      type: 'success',
      showClose: props.duration! > 0,
      onClose: () => {
        operationLoading.value = false;
        handleQuery();
      }
    });
  } else {
    operationLoading.value = false;
  }
};
const handleRemove = (row: TableRowData) => {
  operationLoading.value = true;
  ElMessageBox.confirm(props.removeMessage, props.removeType, {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    title: props.removeMessageTitle,
    type: props.removeType
  })
    .then(() => {
      emits('remove', row, async (flag: string | boolean | Promise<any> = true, ...obj: any[]) => {
        await removeCallback(flag, ...obj);
        // 菜单的子菜单清空后关闭展开
        if (dataChildrenListMap.value[row[treeConfig.value.parentId]].length == 0 && props.isTree) {
          // fix: 处理当菜单只有一个子菜单并被删除，需要将父菜单的展开状态关闭
          tableRef.value?.updateKeyChildren(row[treeConfig.value.parentId] as string, dataChildrenListMap.value[row[treeConfig.value.parentId]]);
        }
      });
    })
    .catch(() => {
      operationLoading.value = false;
    });
};
const handleBatchRemove = () => {
  operationLoading.value = true;
  ElMessageBox.confirm(props.removeMessage, props.removeType, {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    title: props.removeMessageTitle,
    type: props.removeType
  })
    .then(() => {
      emits('batch-remove', multipleSelection.value, async (flag: string | boolean | Promise<any> = true, ...obj: any[]) => {
        await removeCallback(flag, ...obj);
      });
    })
    .catch(() => {
      operationLoading.value = false;
    });
};
const handleDetail = (row: TableRowData) => {
  if (proxyPropsParamsInfo.value['onDetail']) {
    operationLoading.value = true;
    emits('detail', row, () => {
      operationLoading.value = false;
    });
  } else {
    emits('detail', row);
  }
};
const handleAddSon = (row: TableRowData) => {
  // emits('add-son', row);
  if (proxyPropsParamsInfo.value['onAddSon']) {
    operationLoading.value = true;
    emits('add-son', row, () => {
      operationLoading.value = false;
    });
  } else {
    emits('add-son', row);
  }
};
/**
 * 插槽按钮事件
 * @param cb 调用的接口
 * @param refresh 刷新模式
 */
const updateLoading = (cb: Promise<any>, refresh: 'now' | 'first' | '' = 'now') => {
  operationLoading.value = true;
  return new Promise<void>((resolve, reject) => {
    cb.then((res) => {
      if (res[props.code] == props.status) {
        ElMessage({
          message: props.message,
          grouping: true,
          duration: props.duration,
          type: 'success',
          showClose: props.duration! > 0,
          onClose: () => {
            operationLoading.value = false;
            if (refresh === 'now') {
              handleQuery();
            } else if (refresh === 'first') {
              handleQuery(undefined, true);
            }
            resolve();
          }
        });
      } else {
        operationLoading.value = false;
        reject();
      }
    }).catch(() => {
      operationLoading.value = false;
      reject();
    });
  });
};
const handleNeedConfirmEvent = ({
  data,
  eventName,
  message,
  iconType = 'warning',
  confirmText = '确定',
  cancelText = '取消',
  title = '提示'
}: {
  data: TableRowData;
  eventName: string;
  message: string;
  iconType?: typeof props.removeType;
  confirmText?: string;
  cancelText?: string;
  title?: string;
}) => {
  if (!message || !data || !eventName) {
    console.error('提示消息/数据/事件名称不能为空');
  }
  operationLoading.value = true;
  ElMessageBox.confirm(message, iconType, {
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    title: title,
    type: iconType
  })
    .then(() => {
      emits(
        'custom-event',
        {
          eventName,
          data
        },
        async (flag: string | boolean | Promise<any> = true, ...obj: any[]) => {
          await removeCallback(flag, ...obj);
        }
      );
    })
    .catch(() => {
      operationLoading.value = false;
    });
};
defineExpose<MyTableExposed<T>>({
  multipleSelection: multipleSelection.value,
  toggleSelection,
  startQuery,
  query: handleQuery,
  handleNeedConfirmEvent,
  slots,
  originalData: originalData.value,
  updateLoading,
  key: props.tableKey ?? '',
  setCurrentRow,
  setCurrentRowIndex
});
</script>
<style scoped lang="scss">
/* 创建通用隐藏类 hidden-columns*/
:deep(.table-column-hidden) {
  position: absolute !important;
  width: 1px !important;
  min-width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  border: 0 !important;
  //display: none;
}

:deep(.el-table__cell) {
  padding: 13px 0;

  .span {
    line-height: 33px;
  }
}

:deep(.el-table) {
  transition: height 0.1s;
}

.extra {
  color: var(--el-text-color-regular);
  font-weight: normal;
  margin-left: var(--el-pagination-item-gap);
}

:deep(.el-dropdown-menu__item):empty {
  display: none;
}
.table-plus {
  border-radius: 8px;
}
</style>
