import { selectInnerType } from '../components/form/types'
import { selectOptionsGroupType, selectOptionsType } from '../components/select/types'
import { dataItemType, ObjectType } from '../js/types'
import { tableColumnItem } from '../Table/types'

/** 根据列配置推导出的行数据类型：key 为列 prop，索引签名兜底动态字段 */
export type TableRowDataOf<T extends readonly { prop: string }[]> = {
  [K in T[number]['prop']]?: any
} & {
  [key: string]: any
}

/** 表格操作回调：控制 loading 与提示，可传 boolean / string / Promise */
export type MyTableRemoveCallback = (flag: boolean | string | Promise<any>) => void;

/** 新增事件处理器（add 事件实际传 (undefined, callback)） */
export type MyTableAddHandler<T extends object = Record<string, any>> = (row: Partial<T> | undefined, cb: MyTableRemoveCallback) => void;

/** 行内修改事件处理器 */
export type MyTableUpdateHandler<T extends object = Record<string, any>> = (row: Partial<T>, cb: MyTableRemoveCallback) => void;

/** 删除事件处理器 */
export type MyTableRemoveHandler<T extends object = Record<string, any>> = (row: T, cb: MyTableRemoveCallback) => void;

/** 自定义事件处理器（对应 custom-event） */
export type MyTableCustomEventHandler<T extends readonly { prop: string }[] = readonly { prop: string }[]> = (
  row: { eventName: string; data: TableRowDataOf<T> },
  cb: MyTableRemoveCallback
) => void;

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

interface Item {
  desColumn?: string | number | null
  [key: string]: any
}

interface CssValueOptions {
  /** 根字体大小（用于 rem/em 转换），默认 16 */
  rootFontSize?: number
  /** 视口高度（用于 vh 转换），默认 1080 */
  viewportHeight?: number
  /** 视口宽度（用于 vw 转换），默认 1920 */
  viewportWidth?: number
}

class CssValueParser {
  private options: Required<CssValueOptions>

  constructor(options: CssValueOptions = {}) {
    this.options = {
      rootFontSize: options.rootFontSize ?? 16,
      viewportHeight: options.viewportHeight ?? 1080,
      viewportWidth: options.viewportWidth ?? 1920,
    }
  }

  /**
   * 解析 CSS 值为数字（用于比较）
   */
  parseToNumber(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined) return null

    if (typeof value === 'number') {
      return isNaN(value) ? null : value
    }

    if (typeof value === 'string') {
      const trimmed = value.trim().toLowerCase()

      // 匹配数字和单位
      const match = trimmed.match(/^([+-]?\d*\.?\d+)(px|rem|em|%|vh|vw|vmin|vmax)?$/i)

      if (!match) {
        const num = parseFloat(trimmed)
        return isNaN(num) ? null : num
      }

      const num = parseFloat(match[1])
      const unit = match[2] || 'px'

      return this.convertByUnit(num, unit)
    }

    return null
  }

  /**
   * 根据单位转换数值（用于比较）
   */
  private convertByUnit(value: number, unit: string): number {
    switch (unit) {
      case 'px':
        return value
      case 'rem':
      case 'em':
        return value * this.options.rootFontSize
      case 'vh':
        return (value * this.options.viewportHeight) / 100
      case 'vw':
        return (value * this.options.viewportWidth) / 100
      case 'vmin':
        const vmin = Math.min(this.options.viewportWidth, this.options.viewportHeight)
        return (value * vmin) / 100
      case 'vmax':
        const vmax = Math.max(this.options.viewportWidth, this.options.viewportHeight)
        return (value * vmax) / 100
      case '%':
        return value
      default:
        return value
    }
  }
}

/**
 * 获取最大值（返回原始 CSS 值）
 * @param items 数据列表
 * @param defaultValue 默认值（当没有有效值时返回）
 * @param parserOptions 解析选项
 * @returns 最大值对应的原始 CSS 值
 */
export function getMaxDesColumn(
  items: Item[] | null | undefined,
  defaultValue: string | number = 0,
  parserOptions?: CssValueOptions,
): string | number {
  if (!items || items.length === 0) {
    return defaultValue
  }

  const parser = new CssValueParser(parserOptions)

  let maxNumber: number | null = null
  let maxRawValue: string | number | null = null

  for (const item of items) {
    const rawValue = item.desColumn
    if (rawValue === null || rawValue === undefined) continue

    const numericValue = parser.parseToNumber(rawValue)

    if (numericValue !== null) {
      if (maxNumber === null || numericValue > maxNumber) {
        maxNumber = numericValue
        maxRawValue = rawValue
      }
    }
  }

  return maxRawValue !== null ? maxRawValue : defaultValue
}

export function formatNumber(num: number, precision: number) {
  // 如果是整数
  if (Number.isInteger(precision)) {
    return num.toFixed(precision)
  }

  const parts = precision.toString().split('.')
  let integerPart = parseInt(parts[0])
  const decimalPart = parts[1] || ''

  // 🔥 关键修改：将小数部分按字符串长度和值重新解析
  // '2' → 2
  // '20' → 20
  // '02' → 20（前导0占1位，值是2 → 2 * 10^1 = 20）
  let digits
  if (decimalPart.length > 0) {
    // 去掉前导0后的值
    const nonZeroMatch = decimalPart.match(/[1-9]\d*$/)
    if (nonZeroMatch) {
      const value = parseInt(nonZeroMatch[0])
      const zeroCount = decimalPart.length - nonZeroMatch[0].length
      // 如果有前导0，值乘以10的zeroCount次方
      digits = value * Math.pow(10, zeroCount)
    } else {
      // 全是0的情况（如 0.00），默认保留2位
      digits = 2
    }
  } else {
    digits = 2
  }

  if (integerPart === 0) {
    integerPart = 1
  }

  let result

  // 正数：乘以；负数：除以
  if (integerPart > 0) {
    result = num * integerPart // 正数 → 乘法
  } else {
    result = num / Math.abs(integerPart) // 负数 → 除法
  }

  return result.toFixed(Math.min(digits, 100))
}
export const formatDisplayContent = (data: {
  value: string | number | boolean | ObjectType | undefined
  decimalPlaces: undefined | number
  defaultBlock: string
  unit?:
    | string
    | ((
        row: dataItemType,
        prop: string,
        other?: {
          index?: number
          tableColumnFinal?: tableColumnItem[]
          [key: string]: any
        },
      ) => string)
  rowData: any
  other?: any
  prop: any
}) => {
  if ((data.prop as string).includes('.')) {
    const props = data.prop.split('.')
    let ls_data = data.rowData
    props.forEach((prop: string | number) => {
      ls_data = ls_data?.[prop]
    })
    data.value = ls_data
  }
  let content = String(
    typeof data.value === 'number' && typeof data.decimalPlaces === 'number'
      ? formatNumber(data.value, data.decimalPlaces)
      : (data.value ?? data.defaultBlock),
  )

  const unit =
    typeof data.unit === 'string'
      ? data.unit
      : ((data.unit && data.unit(data.rowData, (data.prop || '').trim(), data.other ?? {})) ?? '')

  if (content !== data.defaultBlock && unit) {
    content = content + unit
  }
  return content
}
/**
 * 展平分组/普通 options
 * - 普通：原样返回
 * - 分组：展平，组 disabled 继承给组内选项
 * - 保留所有下标位（禁用项也占位）
 */
export const flattenOptions = (
  options: selectOptionsType[] | selectOptionsGroupType[],
  isGroup: boolean,
): selectOptionsType[] => {
  if (!isGroup) {
    return options as selectOptionsType[]
  }

  return (options as selectOptionsGroupType[]).flatMap((group) =>
    (group.options as selectOptionsType[]).map((item) => ({
      ...item,
      disabled: item.disabled || group.disabled,
    })),
  )
}

/**
 * 按下标就近查找：目标 → 向上 → 向下
 * 越界时：偏小从 0 向下，偏大从末尾向上
 */
export const findByIndex = (
  flatOptions: selectOptionsType[],
  index: number,
): selectOptionsType | undefined => {
  const len = flatOptions.length
  if (len === 0) return undefined

  // 1. 目标本身
  if (index >= 0 && index < len && !flatOptions[index].disabled) {
    return flatOptions[index]
  }

  // 2. 向上
  const startUp = Math.min(index - 1, len - 1)
  for (let i = startUp; i >= 0; i--) {
    if (!flatOptions[i].disabled) return flatOptions[i]
  }

  // 3. 向下
  const startDown = Math.max(index + 1, 0)
  for (let i = startDown; i < len; i++) {
    if (!flatOptions[i].disabled) return flatOptions[i]
  }

  return undefined
}

/**
 * 单值匹配（带兜底）
 * - string : value 匹配，没匹配到 → 第一个未禁用项
 * - number : 下标就近查找，没找到 → 第一个未禁用项
 * - 兜底   : 第一个未禁用项（boolean）
 */
export  const findSingleOption = (flatOptions: selectOptionsType[], isDefault: boolean | string | number): selectOptionsType | undefined => {
  const fallback = () => flatOptions.find((item) => !item.disabled);

  if (typeof isDefault === 'string') {
    const matched = flatOptions.find((item) => !item.disabled && item.value === isDefault);
    return matched ?? fallback();
  }

  if (typeof isDefault === 'number') {
    const matched = findByIndex(flatOptions, isDefault);
    return matched ?? fallback();
  }

  return fallback();
};

/**
 * 多值匹配（按 value 去重）
 * 数组元素支持 string / number 混合
 */
export const findMultipleOptions = (
  flatOptions: selectOptionsType[],
  targets: (string | number)[],
): selectOptionsType[] => {
  const result: selectOptionsType[] = []
  const seen = new Set<string>()

  for (const target of targets) {
    let matched: selectOptionsType | undefined

    if (typeof target === 'string') {
      matched = flatOptions.find((item) => !item.disabled && item.value === target)
    } else if (typeof target === 'number') {
      matched = findByIndex(flatOptions, target)
    }

    if (matched && !seen.has(String(matched.value))) {
      seen.add(String(matched.value))
      result.push(matched)
    }
  }

  return result
}
/**
 * 统一入口（方案 B：仅结果为空时兜底）
 * @param data        selectInnerType / checkboxInnerType
 * @param isGroup     是否分组模式，默认 false
 */
export const findDefaultOptions = (
  data: {
    isDefault?: boolean | string | number | (string | number)[]
    options: selectOptionsType[] | selectOptionsGroupType[]
  },
  isGroup = false,
): selectOptionsType[] => {
  const { isDefault } = data

  // 1. 边界：未设置 / false / 空数组
  if (isDefault === undefined || isDefault === false) return []
  if (Array.isArray(isDefault) && isDefault.length === 0) return []

  // 2. 展平
  const flatOptions = flattenOptions(data.options as any[], isGroup)
  if (flatOptions.length === 0) return []

  // 3. 兜底函数
  const fallback = () => flatOptions.find((item) => !item.disabled)

  // 4. 数组：多值匹配（方案 B）
  if (Array.isArray(isDefault)) {
    const matched = findMultipleOptions(flatOptions, isDefault)
    if (matched.length > 0) return matched
    const fb = fallback()
    return fb ? [fb] : []
  }

  // 5. 单值
  const single = findSingleOption(flatOptions, isDefault)
  return single ? [single] : []
}
