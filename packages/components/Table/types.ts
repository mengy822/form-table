// 定义 Props 类型（提取为独立接口，增强可读性和复用性）
import { VirtualScrollOptions } from '../../directive/virtualTable';
import { ButtonType } from '../js/types';
import type { TableColumnCtx } from 'element-plus';
import type { Component, VNode } from 'vue';
import { CSSProperties } from 'element-plus/es/utils/typescript.mjs';

/** 根据列配置推导出的行数据类型：key 为列 prop，索引签名兜底动态字段 */
export type TableRowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]?: any;
} & {
  [key: string]: any;
};

/** 表格操作回调：控制 loading 与提示，可传 boolean / string / Promise */
export type MyTableRemoveCallback = (flag: boolean | string | Promise<any>) => void;

/** 新增事件处理器（add 事件实际传 (undefined, callback)） */
export type MyTableAddHandler<T extends object = Record<string, any>> = (row: Partial<T> | undefined, cb: MyTableRemoveCallback) => void;

/** 行内修改事件处理器 */
export type MyTableUpdateHandler<T extends object = Record<string, any>> = (row: Partial<T>, cb?: MyTableRemoveCallback) => void;

/** 删除事件处理器 */
export type MyTableRemoveHandler<T extends object = Record<string, any>> = (row: T, cb: MyTableRemoveCallback) => void;

/** 自定义事件处理器（对应 custom-event） */
export type MyTableCustomEventHandler<T extends readonly { prop: string }[] = readonly { prop: string }[]> = (
  row: { eventName: string; data: TableRowDataOf<T> },
  cb: MyTableRemoveCallback
) => void;

/** TableOperations 插槽对象 */
export interface SlotsObject {
  operationBefore?: (props: any) => VNode;
  addSon?: (props: any) => VNode;
  operationAfterAddSon?: (props: any) => VNode;
  detail?: (props: any) => VNode;
  operationAfterDetail?: (props: any) => VNode;
  update?: (props: any) => VNode;
  operationAfterUpdate?: (props: any) => VNode;
  remove?: (props: any) => VNode;
  operationAfter?: (props: any) => VNode;
  [key: string]: any;
}

/** TableOperations 组件 Props */
export interface TableOperationsProps {
  scope: { row: any; $index: number }
  slots?: SlotsObject
  moreButton?: string
  moreButtonType?: ButtonType
  moreButtonTrigger?: 'hover' | 'click'
  queryParams?: { pageNum: number; pageSize: number }
  isNotSimpTransVar?: boolean
  hasOperationText?: boolean
  hasOperationLink?: boolean
  hasOperationName?: boolean
  operationLoading?: boolean
  hasAddSon?: boolean | ((row: any) => boolean | string) | string
  hasAddSonDisabled?: boolean | ((row: any) => boolean) | undefined
  hasAddSonType?: ButtonType
  hasAddSonIcon?: string | object
  hasDetail?: boolean | ((row: any) => boolean | string) | string
  hasDetailDisabled?: boolean | ((row: any) => boolean) | undefined
  hasDetailType?: ButtonType
  hasDetailIcon?: string | object
  hasUpdate?: boolean | ((row: any) => boolean | string) | string
  hasUpdateDisabled?: boolean | ((row: any) => boolean) | undefined
  hasUpdateType?: ButtonType
  hasUpdateIcon?: string | object
  hasRemove?: boolean | ((row: any) => boolean | string) | string
  hasRemoveDisabled?: boolean | ((row: any) => boolean) | undefined
  hasRemoveDisable?: boolean | ((row: any) => boolean)
  hasRemoveType?: ButtonType
  hasRemoveIcon?: string | object
  align?: 'left' | 'center' | 'right'
  getSlotContent?: SlotContentItem[]
  getSlotCount?: number
  simpTransVar?: number
  proxyProps?: {
    onAddSon?: (row: any) => void
    onDetail?: (row: any) => void
    onUpdate?: (row: any) => void
    onRemove?: (row: any) => void
  }
  getCustomLabel?: (scope: any, defaultLabel: string) => string
}

/** 动态内容项：VNode 或内置按钮标识 */
export type SlotContentItem = VNode | 'detail' | 'update' | 'addSon' | 'remove';

/** 表格组件暴露给父组件的方法与状态；T 为列配置数组 */
export interface MyTableExposed<T extends readonly tableColumnItem[] = readonly tableColumnItem[]> {
  multipleSelection: any[];
  toggleSelection: (rows?: tableColumnItem[], ignoreSelectable?: boolean) => void;
  startQuery: () => void;
  query: (queryParam?: Record<string, any>, isFirst?: boolean, source?: 'inner' | 'outer') => void;
  handleNeedConfirmEvent: (params: {
    data: TableRowDataOf<T>;
    eventName: string;
    message: string;
    iconType?: string;
    confirmText?: string;
    cancelText?: string;
    title?: string;
  }) => void;
  slots: import('vue').Slots;
  originalData: any[];
  updateLoading: (cb: Promise<any>, refresh?: 'now' | 'first' | '') => void;
  key: string;
  setCurrentRow: (val: TableRowDataOf<T>) => void;
  setCurrentRowIndex: (index: number) => void;
}

/**
 * 操作列插槽的作用域参数（与 getSlotContent 的 scope_data 对齐）
 * T 为列配置数组类型，data 由列 prop 推导
 */
export interface TableOperationSlotProps<T extends readonly { prop: string }[] = readonly { prop: string }[]> {
  /** 当前行数据 */
  data: TableRowDataOf<T>;
  /** 当前行序号（含分页偏移） */
  index: number;
  text?: boolean;
  link?: boolean;
  loading?: boolean;
}

/**
 * 动态列（列名插槽）的作用域参数
 * 对应 MyTableColumn 中 column.slot 分支传给 generateColumnSlot 的对象
 * T 为列配置数组类型，row 由列 prop 推导
 */
export interface TableColumnSlotProps<T extends readonly { prop: string }[] = readonly { prop: string }[]> {
  /** 当前行数据 */
  row: TableRowDataOf<T>;
  /** 当前列 prop */
  prop: string;
  /** 当前行序号（不含分页偏移） */
  index: number;
  /** 列配置中的 fun 函数 */
  fun?: (...args: any[]) => any;
  /** 当前单元格的值 row[prop] */
  nowData: any;
  loading?: boolean;
}

export interface IsTreeConfig {
  id: string;
  parentId: string;
  children: string;
  firstParentId: string;
}

export interface TableProps<T extends readonly tableColumnItem[] = readonly tableColumnItem[]> {
  /** 是否显示分页 */
  hasPage?: boolean
  /** 合并行/列 */
  spanMethod?: (data: {
    row: any
    column: TableColumnCtx<any>
    rowIndex: number
    columnIndex: number
  }) =>
    | number[]
    | {
        rowspan: number
        colspan: number
      }
  moreButton?: string
  moreButtonType?: ButtonType
  moreButtonTrigger?: 'hover' | 'click'
  virtualScrollConfig?: VirtualScrollOptions
  /** 自定义的合计计算方法 */
  summaryMethod?: (data: { columns: any[]; data: any[] }) => (VNode | string)[]
  /** 是否在表尾显示合计行 */
  showSummary?: boolean
  /** 显示摘要行第一列的文本 */
  sumText?: string
  // 简略模式
  simpTransVar?: number | string
  /** 表格顶部按钮Plain */
  hasTableTopPlain?: boolean
  pageLayout?: string
  tableKey?: string
  pagerCount?: number
  /**是树结构*/
  isTree?: boolean | IsTreeConfig
  /** 是否懒加载（树形结构） */
  lazy?: boolean
  /** 树形结构是否默认展开所有节点 */
  defaultExpandAll?: boolean
  /** 懒加载数据加载函数 */
  loadFun?: (row: any, treeNode: unknown, resolve: (data: any[]) => void) => void
  /** 树形结构配置（子节点字段、是否有子节点字段） */
  treeProps?: { children: string; hasChildren: string }
  //需要设置默认显示子级
  needSetDefaultHasChildren?: (data: any) => boolean
  //不需要设置默认显示子级
  notNeedSetDefaultHasChildren?: (data: any) => boolean
  /** 语言配置 */
  language?: object
  showHeader?: object | boolean
  /** 是否显示序号列（布尔值或自定义列名） */
  hasIndex?: boolean | string
  /** 是否显示选择列（支持函数动态控制） */
  hasSelection?: boolean | ((row: any, index: number) => boolean)
  reserve?: boolean
  /** 是否显示操作列（布尔值或自定义列名） */
  hasOperation?: boolean | string
  /** 操作列总宽度 */
  operationWidth?: number | undefined
  /** 单个操作按钮宽度 */
  oneOperationWidth?: number
  /** 是否显示操作列标题 */
  hasOperationName?: boolean
  /** 表格最大高度 */
  maxHeight?: number | string | undefined
  /** 表格固定高度 */
  height?: number | string | undefined
  /** 基础样式类（用于计算高度等） */
  baseClass?: string
  authHeightExcludeClassName?: string[]
  //默认对齐
  align?: 'center' | 'left' | 'right'
  operationAlign?: 'center' | 'left' | 'right'
  operationFixed?: false | 'left' | 'right'
  hasIndexFixed?: false | 'left' | 'right'
  /** 是否启用最大宽度限制 */
  maxWidth?: boolean
  /** 是否显示【新增】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasAdd?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【新增】按钮图标配置 */
  hasAddIcon?: object
  /** 是否显示【批量删除】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasBatchRemove?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【批量删除】按钮图标配置 */
  hasBatchRemoveIcon?: object
  /** 【批量删除】按钮类型 */
  hasBatchRemoveType?: ButtonType
  /** 是否显示【导入】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasImport?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【导入】按钮图标配置 */
  hasImportIcon?: object
  /** 是否显示【导出】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasExport?: boolean | string | ((data: dataItemType) => boolean | string)
  hasExportDisabled?: (data: dataItemType, dali: any) => boolean
  /** 【导出】按钮图标配置 */
  hasExportIcon?: object
  /** 操作按钮是否显示文本 */
  hasOperationText?: boolean
  /** 操作按钮是否显示链接样式 */
  hasOperationLink?: boolean
  /** 是否显示【详情】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasDetail?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【详情】按钮图标配置 */
  hasDetailIcon?: object
  /** 【详情】按钮类型（对应 UI 库按钮类型） */
  hasDetailType?: ButtonType
  /** 是否显示【新增子节点】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasAddSon?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【新增子节点】按钮图标配置 */
  hasAddSonIcon?: object
  /** 【新增子节点】按钮类型（对应 UI 库按钮类型） */
  hasAddSonType?: ButtonType
  /** 是否显示【修改】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasUpdate?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【修改】按钮图标配置 */
  hasUpdateIcon?: object
  /** 【修改】按钮类型（对应 UI 库按钮类型） */
  hasUpdateType?: ButtonType
  /** 是否显示【删除】按钮（支持布尔值、自定义文本、函数动态控制） */
  hasRemove?: boolean | string | ((data: dataItemType) => boolean | string)
  /** 【删除】按钮图标配置 */
  hasRemoveIcon?: object
  hasRemoveDisable?: boolean | ((data: dataItemType) => boolean)
  /** 【删除】按钮类型（对应 UI 库按钮类型） */
  hasRemoveType?: ButtonType
  /** 表格列配置（必填） */
  tableColumn: T
  /** 查询参数配置 */
  queryParam?: queryParamType
  /** 删除确认提示文本 */
  removeMessage?: string
  /** 删除确认弹窗类型 */
  removeType?: 'warning' | 'info' | 'error' | 'success'
  /** 删除确认弹窗标题 */
  removeMessageTitle?: string
  /** 导出确认提示文本（false 表示不显示确认） */
  exportMessage?: string | boolean
  /** 导出确认弹窗类型 */
  exportType?: 'warning' | 'info' | 'error' | 'success'
  /** 导出确认弹窗标题 */
  exportMessageTitle?: string
  /** 表格数据源（树形结构数据） */
  dataList?: Array<dataItemType> | undefined
  /** 数据源加载函数 */
  dataListFun?: (
    query: {
      [key: string]: any
    },
    cb: (res: string | Promise<any> | any[], ...obj: any[]) => void,
  ) => void
  dataLoadFun?: (query: Record<string, any>) => Promise<any>
  /** 数据源格式配置（数据列表字段、总数字段） */
  dataConfig?: { rows: string; total: string; extra: string }
  /** 数据总数（用于分页） */
  total?: number
  /** 是否高亮当前行 */
  highlightCurrentRow?: boolean
  /** 当前行 Key（用于高亮/选中） */
  currentRowKey?: string | number
  /** 行 className 配置（支持固定字符串或回调函数） */
  rowClassName?: string | ((data: { row: any; rowIndex: number }) => string)
  /** 行样式配置（支持固定对象或回调函数） */
  rowStyle?: CSSProperties | ((data: { row: any; rowIndex: number }) => CSSProperties)
  /** 单元格 className 配置（支持固定字符串或回调函数） */
  cellClassName?:
    | string
    | ((data: { row: any; column: any; rowIndex: number; columnIndex: number }) => string)
  /** 单元格样式配置（支持固定对象或回调函数） */
  cellStyle?:
    | CSSProperties
    | ((data: { row: any; column: any; rowIndex: number; columnIndex: number }) => CSSProperties)
  /** 表头行 className 配置（支持固定字符串或回调函数） */
  headerRowClassName?: string | ((data: { row: any; rowIndex: number }) => string)
  /** 表头行样式配置（支持固定对象或回调函数） */
  headerRowStyle?: CSSProperties | ((data: { row: any; rowIndex: number }) => CSSProperties)
  /** 表头单元格 className 配置（支持固定字符串或回调函数） */
  headerCellClassName?:
    | string
    | ((data: { row: any; column: any; rowIndex: number; columnIndex: number }) => string)
  /** 表头单元格样式配置（支持固定对象或回调函数） */
  headerCellStyle?:
    | CSSProperties
    | ((data: { row: any; column: any; rowIndex: number; columnIndex: number }) => CSSProperties)
  /** 行 Key 配置（用于优化渲染和树形/选择功能） */
  rowKey?: string | ((row: any) => string)
  /** 空数据提示文本 */
  emptyText?: string
  /** 操作成功提示时长（毫秒） */
  duration?: number
  /** 操作成功提示文本 */
  message?: string
  /** 默认空白占位符 */
  defaultBlock?: string
  /** 删除成功的状态码 */
  status?: number | boolean | string
  /** 删除成功的状态码字段 */
  code?: string
  /**导出的默认下载方式*/
  downFun?: (...args: any[]) => any
  /** 默认排序方式 本地/远程*/
  sortable?: boolean
  sortableConfig?: { descending: string | number | boolean; ascending: string | number | boolean }
  searchSortableConfig?: { fieId: string; fieVal: string }
}

export interface query extends queryParamType {
  pageSize: number;
  pageNum: number;
}

export interface queryParamType {
  [key: string]: string | number | undefined | boolean;
}

export interface dataItemType {
  [key: string]: string | number | undefined | boolean;
}

export interface tableColumnItem {
  prop: string;
  label: string;
  isTable?: boolean;
  isForm?: boolean;
  showOverflow?: boolean;
  width?: number;
  unit?:
    | string
    | ((
        row: dataItemType,
        prop: string,
        other?: {
          index?: number;
          tableColumnFinal?: tableColumnItem[];
          [key: string]: any;
        }
      ) => string); //单位
  sortFun?: (...args: any[]) => any;
  sort?: boolean | 'custom';
  sortable?: boolean | 'custom';
  sortProp?: string;
  hidden?: boolean;
  visible?: boolean;
  align?: 'center' | 'left' | 'right';
  fixed?: false | true | 'left' | 'right';
  selectable?: boolean;
  maxWidth?: boolean;
  decimalPlaces?: number;
  merge?: boolean;
  tooltipFormatter?: (data: any) => string | VNode | Component;
  fun?: (
    row: dataItemType,
    prop: string,
    other?: {
      index?: number;
      tableColumnFinal?: tableColumnItem[];
      [key: string]: any;
    }
  ) => string | VNode | Component;
  funDom?: VNode | Component;
  type?: 'number' | 'string';
  classFun?: (
    row: dataItemType,
    prop: string,
    other?: {
      index?: number;
      tableColumnFinal?: tableColumnItem[];
      [key: string]: any;
    }
  ) => string;
  showFun?: (
    row?: queryParamType | any,
    other?: {
      index?: number;
      tableColumnFinal?: tableColumnItem[];
      [key: string]: any;
    }
  ) => boolean;
  slot?: string;
  // render?: any
  header?:
    | string
    | ((
        row: dataItemType,
        prop: string,
        other?: {
          index?: number;
          tableColumnFinal?: tableColumnItem[];
          [key: string]: any;
        }
      ) => string | VNode | Component);

  list?: tableColumnItem[];
}
