/**
 * 高德 JS API 命名空间类型
 * 官方未提供完整类型包，这里对组件实际使用到的类做宽松声明，其余通过索引签名访问
 */
export interface AMapNamespace {
  Map: any
  TileLayer: any
  Polygon: any
  Polyline: any
  Circle: any
  Rectangle: any
  Bounds: any
  LngLat: any
  Pixel: any
  Size: any
  Marker: any
  InfoWindow: any
  MouseTool: any
  MassMarks: any
  Geocoder: any
  DistrictSearch: any
  MarkerCluster: any
  [key: string]: any
}


/** MapLoader 配置项 */
export interface AMapLoaderOptions {
  /** 高德开放平台 key */
  key?: string;
  /** JS API 版本 */
  version?: string;
  /** 需要加载的插件列表 */
  plugins?: string[];
}

/** 逆地理编码响应（仅声明使用到的字段） */
interface RegeoResponse {
  info?: string;
  regeocode?: {
    formatted_address?: string;
    [key: string]: any;
  };
}

/** 行政区查询响应（仅声明使用到的字段） */
interface DistrictResponse {
  info?: string;
  districts?: any[];
}

declare global {
  interface Window {
    /** 高德 JS API 全局对象 */
    AMap?: AMapNamespace;
    /** 高德安全密钥配置 */
    _AMapSecurityConfig?: {
      securityJsCode: string;
    };
    /** 高德 JS API 加载完成回调 */
    initAMap?: () => void;
  }
}


export default function MapLoader({
  key = '',
  version = '2.0',
  plugins = [
    'AMap.Geocoder',
    'AMap.MouseTool',
    'AMap.CircleEditor',
    'AMap.DistrictSearch',
    'AMap.MarkerCluster',
  ],
}) {
  return new Promise((resolve, reject) => {
    if (window.AMap) {
      resolve(window.AMap)
    } else {
      window._AMapSecurityConfig = {
        securityJsCode: '',
      }
      const script = document.createElement('script')
      script.type = 'text/javascript'
      script.async = true
      // script.src ='https://webapi.amap.com/maps?v=1.4.15&key=e75a53fe54d8a6f5ac22cfa27932b81b&plugin=AMap.Geocoder,AMap.MouseTool,AMap.CircleEditor&callback=initAMap'
      script.src = `https://webapi.amap.com/maps?v=${version}&key=${key}&plugin=${plugins.join(',')}&callback=initAMap`

      // script.src = 'http://webapi.amap.com/ui/1.0/main.js'
      script.onerror = reject
      document.head.appendChild(script)
    }

    window.initAMap = () => {
      resolve(window.AMap)
    }
  })
}
export const getAddress = (lat, lng) => {
  return new Promise((resolve, reject) => {
    fetch(
      'https://restapi.amap.com/v3/geocode/regeo?' +
        'platform=JS&' +
        'logversion=2.0&' +
        'key=fea3f2c8a9af2793a6198ddcc9746c6f&' +
        'sdkversion=2.3.5.6&' +
        'appname=http%253A%252F%252F172.16.18.229%252Fzhny%252F' +
        '&csid=402C949C-0BFA-4848-A2E0-1AA567216249' +
        'language=zh_cn&location=' +
        lng +
        ',' +
        lat +
        '&radius=1000',
    )
      .then((res) => res.json())
      .then((res) => {
        if (res.info == 'ok'.toUpperCase()) resolve(res.regeocode.formatted_address)
        else {
          resolve('未知位置')
        }
      })
  })
}
