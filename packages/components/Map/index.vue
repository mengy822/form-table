<template>
  <div class="mapContainer" ref="mapContainer">
    <div :id="mapId" class="map" :style="`width: 100%; height: ${heightInner}`"></div>
    <div class="top-com">
      <slot name="top"></slot>
    </div>
    <div class="left-com">
      <slot name="left"></slot>
    </div>
    <div class="right-com">
      <slot name="right"></slot>
    </div>

    <div class="left-bottom-com">
      <slot name="leftBottom"></slot>
    </div>
    <div class="right-bottom-com">
      <slot name="rightBottom"></slot>
    </div>
    <div class="lnglatSearch">
      <slot name="lnglatSearch"></slot>
      <slot name="tuli"></slot>
    </div>
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-mask">
      <div class="loading-content">
        <div class="loading-spinner"></div>
        <div class="loading-text">{{ loadingText }}</div>
        <div class="loading-progress" v-if="showProgress">
          <div class="progress-bar" :style="{ width: loadingProgress + '%' }"></div>
          <span class="progress-text">{{ loadingProgress }}%</span>
        </div>
      </div>
    </div>
    <div class="playback-control-container" v-if="showPlayback">
      <TrackPlaybackControl
        ref="playbackControl"
        :segments="trackSegments"
        :is-playing="isPlaying"
        :current-segment-index="currentSegmentIndex"
        :current-point-index="currentPointIndex"
        :speed="playbackSpeed"
        :current-segment="currentSegment"
        :current-point="currentPoint"
        :progress="playbackProgress"
        :total-distance="totalDistance"
        :traveled-distance="traveledDistance"
        :hook="hook"
        @toggle-play="togglePlaybackWrapper"
        @reset="resetPlaybackWrapper"
        @set-speed="setPlaybackSpeedWrapper"
        @seek-to="seekToPointWrapper"
        @select-segment="selectSegment"
        @update-options="updatePlaybackOptions"
        @previous-point="previousPoint"
        @next-point="nextPoint"
        :playbackOptions="playbackOptions"
      >
        <template v-slot:overviewData="{ data, dyClass }">
          <slot name="overviewData" :data="data" :dyClass="dyClass"></slot>
        </template>
      </TrackPlaybackControl>
    </div>
  </div>
</template>

<script lang="ts" setup name="MyMap">
import type { ComponentInternalInstance } from 'vue';
import {  computed, getCurrentInstance, onBeforeUnmount, onMounted, type PropType, ref, useTemplateRef, watch } from 'vue';

import AMapLoad, { type AMapNamespace } from './AMap';
import TrackPlaybackControl from './TrackPlaybackControl.vue';
import { useListenDomChange } from '../utils/hooks';
import { getRemainingHeight } from '../js/utils';
import useTrackPlayback, { PlaybackOptions, TrackPoint, TrackSegment, UseTrackPlaybackReturn } from '../utils/useTrackPlayback';

// ==================== 类型定义 ====================

// 定义绘制相关类型
type DrawMode = 'Marker' | 'Circle' | 'Polyline' | 'Rectangle' | 'Polygon' | '';

/** 支持的绘制类型 */
type DrawType = 'Marker' | 'Circle' | 'Polyline' | 'Rectangle' | 'Polygon';

/**
 * stopDraw 清理目标：
 * - number：原有模式（1=清理临时元素，2=强制清理临时元素，-1=清理非临时元素）
 * - string / string[]：按绘制元素唯一 ID 定向删除，不影响其他元素
 */
type StopDrawTarget = number | string | string[];

/** 标记点/图形节点数据 */
export interface PointData {
  /** 纬度 */
  lat: number;
  /** 经度 */
  lng: number;
  /** 绘制元素唯一 ID，由 startDraw 写入；外部传入相同 ID 表示更新该元素 */
  id?: string;
  /** 同 id，优先从 extData 透传时使用，两者等价 */
  drawId?: string;
  /** 标记文字 */
  txt?: string;
  /** 自定义 class */
  class?: string;
  /** 自定义 style */
  style?: string;
  /** 边线颜色 */
  color?: string;
  /** 填充颜色 */
  fillColor?: string;
  /** 填充透明度 */
  fillOpacity?: number;
  /** 是否/放大到指定级别，false 时不改变缩放级别 */
  zoom?: boolean | number;
  /** 点击元素时是否移动地图到元素位置并缩放，默认 true；false 时仅触发 cb/popup */
  clickMove?: boolean;
  /** 圆形半径（米），圆形要素使用首个点的该字段 */
  radius?: number;
  _isTempDraw?: boolean;
  /** 信息窗内容（可为字符串/Promise/函数） */
  popup?: string | ((data: { [key: string]: string | number } | undefined) => string | Promise<string>);
  /** 点击回调，第二个参数为当前绘制元素的唯一 ID */
  cb?: (point: PointData, drawId: string) => void;
  /** 附加业务数据 */
  extData?: Record<string, any>;

  [key: string]: any;
}

/** 绘制完成后提取的坐标结果 */
interface DrawCoordinatesResult {
  polygon: any;
  sum?: string;
  len?: number[] | string;
  type: string;
}

/** 地图视野信息 */
interface MapBoundsInfo {
  bounds: any;
  zoom: number;
  center: any;
  range: { x: number; y: number; width: number; height: number };
}

/** 轨迹段入参：外部调用时 id/name 可缺省，加载时自动补全 */
type TrackSegmentInput = Omit<TrackSegment, 'id' | 'name'> & Partial<Pick<TrackSegment, 'id' | 'name'>>;

/** 归一化轨迹段数据，补全 hook 所需的 id/name */
const normalizeSegments = (list: TrackSegmentInput[]): TrackSegment[] => {
  return list.map((seg, index) => ({
    ...seg,
    id: seg.id ?? index,
    name: seg.name ?? `segment-${index + 1}`
  }));
};

// 加载状态
const isLoading = ref(false);
const loadingText = ref('加载中...');
const loadingProgress = ref(0);
const showProgress = ref(true);

// 所有 ref 声明
const mapId = computed(() => {
  return window.location.href.toString();
});
const lnglat = ref('');
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const props = defineProps({
  onlyByOne: {
    type: Boolean,
    default: true
  },
  showMarkers: {
    type: Boolean,
    default: true
  },
  selectGrid: {
    type: Object as PropType<Record<string, any>>,
    default: () => {
      return {};
    }
  },
  center: {
    type: Array as PropType<Array<string | number>>,
    default: (): Array<string | number> => {
      return [];
    }
  },
  zoom: {
    type: Number,
    default: 5
  },
  minZoom: {
    type: Number,
    default: 2
  },
  maxZoom: {
    type: Number,
    default: 26
  },
  disableClustering: {
    type: Number,
    default: undefined
  },
  showGrid: {
    type: Boolean,
    default: false
  },
  showDefaultSlot: {
    type: Boolean,
    default: true
  },
  gridType: {
    type: String as PropType<'big' | 'small'>,
    default: 'small'
  },
  iconSize: {
    type: Array as PropType<number[]>,
    default: (): number[] => {
      return [24, 36];
    }
  },
  iconUrl: {
    type: String,
    default: 'mark_bs'
  },
  height: {
    type: String,
    default: undefined
  },
  highLightColor: {
    type: String,
    default: '#00FF00'
  },
  baseClass: {
    type: String,
    default: '.app-main'
  },
  lowLightColor: {
    type: String,
    default: '#ff7f00'
  },
  draw: {
    type: Boolean,
    default: false
  },
  // 性能优化配置
  maxPoints: {
    type: Number,
    default: 5000
  },
  batchSize: {
    type: Number,
    default: 1000
  },
  enableLazyLoad: {
    type: Boolean,
    default: true
  }
});

// 所有 ref
const mapContainer = useTemplateRef('mapContainer');
const imageMap = ref<Record<string, string>>({});
const heightInner = ref('100vh');
const isMapReady = ref(false);
const showPlayback = ref(false);
const trackSegments = ref<TrackSegment[]>([]);
const playbackControl = ref<InstanceType<typeof TrackPlaybackControl>>();
const hook = ref<UseTrackPlaybackReturn>();
const playbackOptions = ref<Required<PlaybackOptions>>({
  speed: 1,
  autoCenter: false,
  showTrack: true,
  showMarkers: true,
  loop: false
});
const drawType = ref<DrawType | ''>('');

// 普通变量
/** 高德地图实例（AMap.Map） */
let mapInstance: any = null;
/** 单点标记（leaflet 兼容逻辑使用） */
let marker: any = null;
/** 地图实例就绪等待队列 */
let resolveQueue: Array<(map?: any) => void> = [];
let drawLayerGrounp: any = null;
/** 已绘制的图形图层集合 */
let layerGroup: any[] | null = null;
let markers: any[] = [];
let overlays: any[] = [];

/**
 * 绘制元素唯一 ID -> 地图元素映射。
 * 每次 startDraw / 交互式绘制都会登记，更新或删除时通过该映射精确定位，
 * 避免依赖遍历 getAllOverlays 后按业务字段猜测。
 */
const drawOverlayMap = new Map<string, any>();
/** crypto.randomUUID 不可用时的自增种子 */
let drawIdSeed = 0;
/** 高德鼠标绘制插件（AMap.MouseTool） */
let drawPlugin: any = null;
const drawControl: any = null;

/** 高德 JS API 命名空间（createMap 中赋值） */
let AMap: AMapNamespace;
let isMapDestroyed = false;
let isComponentUnmounted = false;
let isHookInitialized = false;

// 清理资源结构
// drawId 用于元素被按 ID 删除时，同步移除它注册的 click / draw 事件，避免残留回调
const cleanupResources = {
  markers: [] as any[],
  overlays: [] as any[],
  infoWindows: [] as any[],
  eventHandlers: [] as { type: string; handler: (...args: any[]) => void; drawId?: string }[],
  timers: [] as NodeJS.Timeout[],
  drawPlugin: null as any,
  layerGroup: null as any,
  hook: null as any
};

// emits 定义
const emits = defineEmits(['click', 'drawCreatedBack', 'mapmove', 'loadProgress', 'mapReady', 'playbackOptionsUpdated']);


// ==================== 🔴 修改1：正确的让出主线程工具函数 ====================

// ✅ 使用 MessageChannel 让出主线程（最快，推荐）
const yieldToMainThread = () => {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      resolve(true);
    };
    channel.port2.postMessage(null);
  });
};

// ✅ 使用 setTimeout 让出主线程（兼容性最好）
const yieldToMainThreadWithTimeout = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, 0);
  });
};

// ✅ 使用 requestIdleCallback 让出主线程（浏览器空闲时执行）
const yieldToMainThreadWithIdle = () => {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => {
        resolve(true);
      });
    } else {
      setTimeout(() => resolve(true), 0);
    }
  });
};

// 组合使用
const yieldControl = (type: 'timeout' | 'message' | 'idle' = 'message') => {
  switch (type) {
    case 'timeout':
      return yieldToMainThreadWithTimeout();
    case 'message':
      return yieldToMainThread();
    case 'idle':
      return yieldToMainThreadWithIdle();
    default:
      return yieldToMainThread();
  }
};

// ==================== 清理函数 ====================

const cleanupMapEvents = () => {
  if (!mapInstance) return;
  try {
    cleanupResources.eventHandlers.forEach(({ type, handler }) => {
      if (mapInstance && typeof mapInstance.off === 'function') {
        mapInstance.off(type, handler);
      }
    });
    cleanupResources.eventHandlers = [];
  } catch (e) {
    console.warn('清理地图事件失败:', e);
  }
};

const cleanupAllResources = () => {
  if (isMapDestroyed) return;
  try {
    cleanupMapEvents();

    cleanupResources.markers.forEach((marker) => {
      try {
        if (mapInstance && typeof mapInstance.remove === 'function') {
          mapInstance.remove(marker);
        }
        if (typeof marker.destroy === 'function') {
          marker.destroy();
        }
      } catch (e) {}
    });
    cleanupResources.markers = [];

    cleanupResources.overlays.forEach((overlay) => {
      try {
        if (mapInstance && typeof mapInstance.remove === 'function') {
          mapInstance.remove(overlay);
        }
        if (typeof overlay.destroy === 'function') {
          overlay.destroy();
        }
      } catch (e) {}
    });
    cleanupResources.overlays = [];

    cleanupResources.infoWindows.forEach((infoWindow) => {
      try {
        if (typeof infoWindow.close === 'function') {
          infoWindow.close();
        }
        if (typeof infoWindow.destroy === 'function') {
          infoWindow.destroy();
        }
      } catch (e) {}
    });
    cleanupResources.infoWindows = [];

    if (cleanupResources.drawPlugin) {
      try {
        if (typeof cleanupResources.drawPlugin.close === 'function') {
          cleanupResources.drawPlugin.close();
        }
        if (typeof cleanupResources.drawPlugin.destroy === 'function') {
          cleanupResources.drawPlugin.destroy();
        }
      } catch (e) {}
      cleanupResources.drawPlugin = null;
    }

    if (cleanupResources.hook) {
      try {
        if (typeof cleanupResources.hook.clearLayers === 'function') {
          cleanupResources.hook.clearLayers();
        }
        if (typeof cleanupResources.hook.pause === 'function') {
          cleanupResources.hook.pause();
        }
        if (cleanupResources.hook.currentSegmentIndex) {
          cleanupResources.hook.currentSegmentIndex.value = 0;
        }
        if (cleanupResources.hook.currentPointIndex) {
          cleanupResources.hook.currentPointIndex.value = 0;
        }
      } catch (e) {}
    }

    cleanupResources.timers.forEach((timer) => {
      try {
        clearTimeout(timer);
        clearInterval(timer);
      } catch (e) {}
    });
    cleanupResources.timers = [];

    if (cleanupResources.layerGroup) {
      try {
        if (mapInstance && typeof mapInstance.remove === 'function') {
          mapInstance.remove(cleanupResources.layerGroup);
        }
      } catch (e) {}
      cleanupResources.layerGroup = null;
    }

    markers = [];
    overlays = [];
    layerGroup = null;
    drawPlugin = null;
    drawLayerGrounp = null;
    drawOverlayMap.clear();
  } catch (e) {
    console.warn('清理资源时出错:', e);
  }
};

const destroyMap = () => {
  if (isMapDestroyed) return;
  isMapDestroyed = true;
  try {
    cleanupAllResources();
    if (mapInstance) {
      if (typeof mapInstance.off === 'function') {
        mapInstance.off();
      }
      if (typeof mapInstance.destroy === 'function') {
        mapInstance.destroy();
      }
      mapInstance = null;
    }
    isMapReady.value = false;
  } catch (e) {
    console.warn('销毁地图失败:', e);
  }
};

// ==================== 工具函数 ====================

const getMapInstance = (): Promise<any> => {
  return new Promise((resolve) => {
    if (mapInstance) return resolve(mapInstance);
    else {
      resolveQueue.push(resolve);
    }
  });
};

const removeLayer = (lay: any | any[]) => {
  if (Array.isArray(lay)) {
    for (let i = 0; i < lay.length; i++) {
      mapInstance.removeLayer(lay[i]);
    }
  } else mapInstance.removeLayer(lay);
};
/**
 * 经度
 * @param {*} s
 */
function isLng(s) {
  return /^[-+]?(180(\.0{1,6})?|((1[0-7]\d)|([1-9]?\d))(\.\d{1,6})?)$/.test(s);
}

/**
 * 纬度
 * @param {*} s
 */
function isLat(s) {
  return /^[-+]?(90(\.0{1,6})?|([1-8]?\d)(\.\d{1,6})?)$/.test(s);
}

const mapSetCenter = async (): Promise<boolean | void> => {
  const lng = lnglat.value.split(',')[0];
  const lat = lnglat.value.split(',')[1];
  if (!isLng(lng)) {
    console.error('请输入正确的经纬度，中间用,分隔');
    return false;
  }
  if (!isLat(lat)) {
    console.error('请输入正确的经纬度，中间用,分隔');
    return false;
  }
  const obj = [lat, lng];
  await getMapInstance();
  mapInstance.setView(obj);
};

const getBounds = (): MapBoundsInfo => {
  const size = mapInstance?.getSize();
  size.x = size.width;
  size.y = size.height;
  return {
    bounds: mapInstance?.getBounds(),
    zoom: mapInstance?.getZoom(),
    center: mapInstance?.getCenter(),
    range: size
  };
};

const loadImages = async (): Promise<void> => {
  const modules = import.meta.glob('@/assets/images/map/*.{png,jpg,jpeg,svg}');
  for (const path in modules) {
    const module = (await modules[path]()) as { default: string };
    const imageName = path.split('/').pop()!.split('.')[0];
    imageMap.value[imageName] = module.default;
  }
};

// ==================== 地图初始化 ====================

const initPl = async (): Promise<void> => {
  await getMapInstance();
  if (props.showGrid) {
  } else if (props.draw) {
    initDrawCtrl();
  } else {
    const internal = getCurrentInstance();
    const onEmit = (internal?.vnode.props || {}) as Record<string, any>;
    if (onEmit['onMapmove'] || !internal) {
      const zoomEndHandler = () => {
        emits('mapmove', getBounds());
      };
      const moveEndHandler = () => {
        emits('mapmove', getBounds());
      };
      mapInstance.on('zoomend', zoomEndHandler);
      cleanupResources.eventHandlers.push({ type: 'zoomend', handler: zoomEndHandler });
      mapInstance.on('moveend', moveEndHandler);
      cleanupResources.eventHandlers.push({ type: 'moveend', handler: moveEndHandler });
    }
    if (onEmit['onClick'] || !internal) {
      const clickHandler = (e: any) => {
        const lat = e.lnglat.lat,
          lng = e.lnglat.lng;
        if (props.onlyByOne) {
          if (marker != null) removeLayer(marker);
          // marker = new L.Marker([lat, lng], { icon: icon.value }).addTo(mapInstance!);
          emits('click', { lat: lat, lng: lng });
        }
      };
      mapInstance.on('click', clickHandler);
      cleanupResources.eventHandlers.push({ type: 'click', handler: clickHandler });
    }
  }
};

/**
 * 探测单张瓦片能否出图（所有源通用）
 */
const probeByImg = (url: string, timeout = 1500, maxRetry = 5): Promise<boolean> => {
  return new Promise((resolve) => {
    let retryCount = 0;

    const attempt = () => {
      const img = new Image();
      let settled = false;

      const finish = (ok: boolean, isAbort = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
        img.onabort = null;

        if (ok) {
          resolve(true);
          return;
        }

        // 取消/超时 → 重试
        if (isAbort && retryCount < maxRetry) {
          retryCount++;
          // 小延迟后重试，避免连续被取消
          setTimeout(attempt, 150);
          return;
        }

        // 真失败 或 重试耗尽
        resolve(false);
      };

      const timer = setTimeout(() => {
        img.src = '';
        finish(false, true); // 超时当取消处理，允许重试
      }, timeout);

      img.onload = () => finish(img.naturalWidth > 1 && img.naturalHeight > 1);
      img.onerror = () => finish(false, false); // 真失败，不重试
      img.onabort = () => finish(false, true); // 取消 → 重试

      img.src = url;
    };

    attempt();
  });
};

/**
 * 占位符替换（统一处理两种格式），把 z/x/y/l 换成 1
 */
const buildProbeUrl = (tpl: string, subdomain?: string): string => {
  let url = tpl
    .replace(/\[z\]/g, '1')
    .replace(/\[x\]/g, '1')
    .replace(/\[y\]/g, '1')
    .replace(/\[l\]/g, '1')
    .replace(/\{z\}/g, '1')
    .replace(/\{x\}/g, '1')
    .replace(/\{y\}/g, '1');
  if (subdomain) {
    url = url.replace(/t\{[^}]*\}/, subdomain);
  }
  return url;
};

/**
 * 探测 GeoVisEarth（单域名，探一次）
 */
const checkGeoVis = (urlTemplate: string, timeout = 1500): Promise<boolean> => {
  return probeByImg(buildProbeUrl(urlTemplate), timeout);
};

/**
 * 探测天地图：并发探 t0~t7，任意一个出图即可用
 */
const checkTianditu = (urlTemplate: string, timeout = 1500): Promise<boolean> => {
  const subMatch = urlTemplate.match(/t\{([^}]*)\}/);

  // 没有子域名占位符，直接探一次
  if (!subMatch) {
    return probeByImg(buildProbeUrl(urlTemplate), timeout);
  }

  const subdomains = subMatch[1].split(',').map((s) => s.trim());

  // 并发探测，任意一个出图即 true
  return new Promise<boolean>((resolve) => {
    let pending = subdomains.length;
    let settled = false;

    subdomains.forEach((sub) => {
      const url = buildProbeUrl(urlTemplate, `t${sub}`);
      probeByImg(url, timeout).then((ok) => {
        if (settled) return;
        if (ok) {
          settled = true;
          resolve(true);
        } else if (--pending === 0) {
          settled = true;
          resolve(false);
        }
      });
    });
  });
};

/**
 * 降级链：GeoVisEarth -> 天地图 -> 高德
 */
const probeCache = new Map<string, boolean>();

const decideLayers = async (
  zkxt_satellite_layer: any,
  tianditu_cia_layer: any,
  tianditu_img_c_layer: any
): Promise<{ name: string; layers: any[]; cachedName?: string }> => {
  const geovisUrl = (zkxt_satellite_layer as any)?._tileUrl as string | undefined;
  const tdtUrl = (tianditu_cia_layer as any)?._tileUrl as string | undefined;
  const FINAL_LAYER_KEY = 'FINAL_LAYER_KEY';
  try {
    const cachedName = sessionStorage.getItem(FINAL_LAYER_KEY);
    if (cachedName === 'geovis') {
      return { name: 'geovis', cachedName, layers: [zkxt_satellite_layer, tianditu_cia_layer] };
    }
    if (cachedName === 'tianditu') {
      return { name: 'tianditu', cachedName, layers: [tianditu_img_c_layer, tianditu_cia_layer] };
    }
    if (cachedName === 'amap') {
      return { name: 'amap', cachedName, layers: [new AMap.TileLayer()] };
    }
  } catch {}

  // ---- 1) GeoVisEarth ----
  if (geovisUrl) {
    let ok = probeCache.get('geovis');
    if (ok === undefined) {
      ok = await checkGeoVis(geovisUrl);
      probeCache.set('geovis', ok);
    }
    if (ok) {
      sessionStorage.setItem(FINAL_LAYER_KEY, 'geovis');
      return { name: 'geovis', layers: [zkxt_satellite_layer, tianditu_cia_layer] };
    }
  }

  // ---- 2) 天地图 ----
  if (tdtUrl) {
    let ok = probeCache.get('tianditu');
    if (ok === undefined) {
      ok = await checkTianditu(tdtUrl);
      probeCache.set('tianditu', ok);
    }
    if (ok) {
      sessionStorage.setItem(FINAL_LAYER_KEY, 'tiandutu');
      return { name: 'tianditu', layers: [tianditu_img_c_layer, tianditu_cia_layer] };
    }
  }
  sessionStorage.setItem(FINAL_LAYER_KEY, 'amap');
  // ---- 3) 高德兜底 ----
  return { name: 'amap', layers: [new AMap.TileLayer()] };
};

const createMap = async (divId: string, center: Array<string | number> = []): Promise<void> => {
  const corner1 = [180, -90];
  const corner2 = [-180, 90];
  if ((center || []).length === 0) {
    center = [108.41339, 34.91092];
    if (props.selectGrid.bndCoords) {
      center = [props.selectGrid.lat, props.selectGrid.lon];
    }
  }
  let zoom = props.zoom;
  zoom = zoom < props.minZoom ? props.minZoom : zoom;
  zoom = zoom > props.maxZoom ? props.maxZoom : zoom;
  AMap = await AMapLoad({});
  const zkxtToken = window.serverConfig.zkxt || '';
  const tdtToken = window.serverConfig.tdt || '';
  const zkxt_satellite_layer = new AMap.TileLayer({
    getTileUrl: `https://api.open.geovisearth.com/pj/base/v1/img/[z]/[x]/[y]?format=webp&tmsIds=w&token=${zkxtToken}`
  });
  const tianditu_cia_layer = new AMap.TileLayer({
    getTileUrl: `https://t{0,1,2,3,4,5,6,7}.tianditu.gov.cn/DataServer?T=cia_w&tk=${tdtToken}&x=[x]&y=[y]&l=[z]`,
    zIndex: 90
  });
  const tianditu_img_c_layer = new AMap.TileLayer({
    getTileUrl: `https://t{0,1,2,3,4,5,6,7}.tianditu.gov.cn/DataServer?T=img_w&tk=${tdtToken}&x=[x]&y=[y]&l=[z]`,
    zIndex: 10
  });

  // console.log(zkxt_cia_layer._tileUrl);
  // console.log(tianditu_cia_c_layer._tileUrl);
  // let layers: any[] = [];
  // if (import.meta.env.VITE_APP_MAP_TYPE === 'tdt' || serverConfig.mapType === 'tdt') {
  //   layers = [tianditu_img_c_layer, tianditu_cia_c_layer];
  //   // layers = [new AMap.TileLayer()];
  // } else {
  //   layers = [zkxt_satellite_layer, tianditu_cia_layer];
  // }
  // layers = [zkxt_satellite_layer, tianditu_cia_layer];

  const map = new AMap.Map(divId, {
    center: center,
    maxZoom: props.maxZoom,
    minZoom: props.minZoom,
    zoom: zoom,
    showIndoorMap: false,
    layers: [new AMap.TileLayer()]
  });

  // 非 amap 配置才走降级链
  if (import.meta.env.VITE_APP_MAP_TYPE !== 'amap' || window.serverConfig.mapType !== 'amap') {
    const { name, cachedName, layers } = await decideLayers(zkxt_satellite_layer, tianditu_cia_layer, tianditu_img_c_layer);
    // console.log('图层降级结果:', name, cachedName);
    if (name != 'amap') map.setLayers(layers);
  }

  const completeHandler = () => {
    mapInstance = map;
    resolveQueue.forEach((resolve) => resolve(mapInstance));
    resolveQueue = [];
    isMapReady.value = true;
    emits('mapmove', getBounds());
    emits('mapReady', mapInstance);
    initPl();
  };
  map.on('complete', completeHandler);
  cleanupResources.eventHandlers.push({ type: 'complete', handler: completeHandler });
};

const setupMapEvents = (map: any) => {
  cleanupMapEvents();
};

// ==================== 坐标转换函数 ====================

const PI = 3.1415926535897932384626;
const a = 6378245.0;
const ee = 0.00669342162296594323;

const wgs84ToGcj02 = (lng: number, lat: number): [number, number] => {
  if (typeof lng !== 'number' || typeof lat !== 'number') {
    throw new Error('坐标参数必须是数字类型');
  }
  lat = +lat;
  lng = +lng;
  if (isNaN(lng) || isNaN(lat)) {
    throw new Error('坐标参数包含无效数字');
  }
  if (out_of_china(lng, lat)) {
    return [lng, lat];
  }
  let dlat = transformlat(lng - 105.0, lat - 35.0);
  let dlng = transformlng(lng - 105.0, lat - 35.0);
  const radlat = (lat / 180.0) * PI;
  let magic = Math.sin(radlat);
  magic = 1 - ee * magic * magic;
  const sqrtmagic = Math.sqrt(magic);
  dlat = (dlat * 180.0) / (((a * (1 - ee)) / (magic * sqrtmagic)) * PI);
  dlng = (dlng * 180.0) / ((a / sqrtmagic) * Math.cos(radlat) * PI);
  const mgLat = lat + dlat;
  const mgLng = lng + dlng;
  return [mgLng, mgLat];
};

const gcj02towgs84 = (lng: number, lat: number): [number, number] => {
  lat = +lat;
  lng = +lng;
  if (out_of_china(lng, lat)) {
    return [lng, lat];
  } else {
    let dlat = transformlat(lng - 105.0, lat - 35.0);
    let dlng = transformlng(lng - 105.0, lat - 35.0);
    const radlat = (lat / 180.0) * PI;
    let magic = Math.sin(radlat);
    magic = 1 - ee * magic * magic;
    const sqrtmagic = Math.sqrt(magic);
    dlat = (dlat * 180.0) / (((a * (1 - ee)) / (magic * sqrtmagic)) * PI);
    dlng = (dlng * 180.0) / ((a / sqrtmagic) * Math.cos(radlat) * PI);
    const mglat = lat + dlat;
    const mglng = lng + dlng;
    return [lng * 2 - mglng, lat * 2 - mglat];
  }
};

const out_of_china = (lng: number, lat: number): boolean => {
  lat = +lat;
  lng = +lng;
  return !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55);
};

const transformlat = (lng: number, lat: number): number => {
  lat = +lat;
  lng = +lng;
  let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng));
  ret += ((20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(lat * PI) + 40.0 * Math.sin((lat / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((lat / 12.0) * PI) + 320 * Math.sin((lat * PI) / 30.0)) * 2.0) / 3.0;
  return ret;
};

const transformlng = (lng: number, lat: number): number => {
  lat = +lat;
  lng = +lng;
  let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng));
  ret += ((20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(lng * PI) + 40.0 * Math.sin((lng / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((lng / 12.0) * PI) + 300.0 * Math.sin((lng / 30.0) * PI)) * 2.0) / 3.0;
  return ret;
};

// ==================== 绘图相关函数 ====================

const initDrawCtrl = async (): Promise<void> => {
  await getMapInstance();
  mapInstance.off('click');
  drawPlugin = new AMap.MouseTool(mapInstance);
  cleanupResources.drawPlugin = drawPlugin;
};

/**
 * 生成全局唯一绘制元素 ID。
 * 现代浏览器优先使用 crypto.randomUUID；老环境降级为时间戳 + 自增序号 + 随机数。
 */
const generateDrawId = (): string => {
  const cryptoApi = typeof window !== 'undefined' ? (window.crypto as any) : undefined;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  drawIdSeed += 1;
  return `draw-${Date.now().toString(36)}-${drawIdSeed.toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

/** 优先使用调用方传入的 id/drawId，否则生成新的 UUID */
const getDrawId = (source: any): string => {
  const id = source?.drawId ?? source?.id ?? source?._opts?.extData?.drawId ?? source?._drawId;
  return id === undefined || id === null || id === '' ? generateDrawId() : String(id);
};

/**
 * 把 drawId 合并进业务 extData。
 * 保留调用方原有业务字段，避免写入 ID 后丢失 extData。
 */
const buildExtDataWithDrawId = (extData: any, drawId: string): Record<string, any> => {
  const data = extData && typeof extData === 'object' && !Array.isArray(extData) ? extData : {};
  return { ...data, drawId };
};

/** 把唯一 ID 写入地图元素及其 extData */
const attachDrawId = (overlay: any, source: any, drawId: string, extData?: any) => {
  if (!overlay) return;
  overlay._drawId = drawId;
  overlay._isTempDraw = source?._isTempDraw ?? overlay._isTempDraw ?? true;
  const nextExtData = buildExtDataWithDrawId(extData ?? source?.extData, drawId);
  if (typeof overlay.setExtData === 'function') {
    overlay.setExtData(nextExtData);
  } else if (overlay._opts) {
    overlay._opts.extData = nextExtData;
  }
};

/** 登记绘制元素，供后续按 ID 更新或删除 */
const registerDrawOverlay = (overlay: any, drawId: string) => {
  if (overlay) drawOverlayMap.set(drawId, overlay);
};

/**
 * 从内部集合、ID 映射和事件队列中注销元素。
 * 只清理引用，不负责从地图实例移除；detachOverlay 会复用该方法。
 */
const unregisterOverlay = (overlay: any) => {
  if (!overlay) return;
  const id = overlay._drawId ?? overlay?._opts?.extData?.drawId;
  if (id !== undefined && id !== null && id !== '') {
    const drawId = String(id);
    if (drawOverlayMap.get(drawId) === overlay) drawOverlayMap.delete(drawId);
    cleanupResources.eventHandlers = cleanupResources.eventHandlers.filter((item) => item.drawId !== drawId);
  }
  overlays = overlays.filter((item) => item !== overlay);
  markers = markers.filter((item) => item !== overlay);
  cleanupResources.overlays = cleanupResources.overlays.filter((item) => item !== overlay);
  cleanupResources.markers = cleanupResources.markers.filter((item) => item !== overlay);
  if (layerGroup) layerGroup = layerGroup.filter((item) => item !== overlay);
};

/** 从地图和内部集合中彻底移除一个绘制元素 */
const detachOverlay = (overlay: any) => {
  if (!overlay) return;
  try {
    mapInstance?.remove?.(overlay);
  } catch (e) {}
  try {
    overlay.destroy?.();
  } catch (e) {}
  unregisterOverlay(overlay);
};

/** 按唯一 ID 删除指定绘制元素 */
const removeDrawOverlayById = (id: number | string): boolean => {
  if (id === undefined || id === null || id === '') return false;
  const overlay = getDrawOverlayById(id);
  if (!overlay) return false;
  detachOverlay(overlay);
  return true;
};

/** 按唯一 ID 获取已登记的地图元素，业务侧可用于检查元素是否存在 */
const getDrawOverlayById = (id: number | string) => drawOverlayMap.get(String(id));

/** 为图形元素绑定 click 回调，并把唯一 ID 传给回调 */
const attachClickCallback = (overlay: any, source: any, drawId: string) => {
  const cb = source?.cb;
  if (typeof cb !== 'function' || !overlay?.on) return;
  const clickHandler = (e: any) => {
    const point: PointData = {
      ...source,
      id: drawId,
      drawId,
      lat: e?.lnglat?.lat ?? source?.lat,
      lng: e?.lnglat?.lng ?? source?.lng
    };
    cb(point, drawId);
  };
  overlay.on('click', clickHandler);
  cleanupResources.eventHandlers.push({ type: 'click', handler: clickHandler, drawId });
};

/**
 * 停止绘制 / 清理元素。
 * - 传字符串或字符串数组：按元素唯一 ID 定向删除
 * - 传数字：沿用原有清理规则，兼容历史调用（stopDraw()、stopDraw(2)、stopDraw(-1)）
 */
const stopDraw = (target: StopDrawTarget = 1) => {
  if (drawPlugin) {
    drawPlugin.close();
  }
  if (typeof target === 'string') {
    removeDrawOverlayById(target);
  } else if (Array.isArray(target)) {
    target.forEach((id) => removeDrawOverlayById(id));
  } else if (mapInstance && mapInstance.getAllOverlays) {
    const can_clear = target;
    const currentOverlays = mapInstance.getAllOverlays();
    currentOverlays.forEach((overlay: any) => {
      const extDataCan_clear = overlay?._opts?.extData?.can_clear ?? true;
      const shouldRemove =
        (((extDataCan_clear && can_clear === 1) || can_clear === 2) && overlay._isTempDraw) || (can_clear === -1 && overlay._isTempDraw === false);
      if (shouldRemove) detachOverlay(overlay);
    });
  }
  mapInstance?.setDefaultCursor('default');
};

/**
 * 绘制指定图形。
 * 第二个参数对所有要素类型统一为 PointData[]：
 * - Polygon / Polyline / Rectangle / Marker / Info：点位数组
 * - Circle：points[0] 为圆心，radius 写在 points[0].radius（米）
 * - 无坐标点时进入交互式绘制，绘制完成由 drawCreatedBack 回传 ID
 * - 点数据中的 id/drawId 作为元素唯一 ID：不传自动生成，传入已存在 ID 则更新该元素
 * - zhuanzhu 控制本次绘制是否聚焦；批量绘制后可调用组件暴露的 zhuanzhu() 聚焦全部元素
 */
const startDraw = async (
  idx: DrawType | 'Info',
  latLngs: PointData[] = [],
  isClear: boolean | number = true,
  zhuanzhu: boolean = true
): Promise<void> => {
  await getMapInstance();
  mapInstance?.setDefaultCursor('default');
  if (isClear) stopDraw(typeof isClear == 'boolean' ? undefined : isClear);

  // 内部统一使用 PointData[]；圆形额外兼容旧 [center, radius] 写法
  const points = normalizeDrawPoints(latLngs as LegacyDrawPoint[], idx === 'Circle');
  console.log('points', points);
  if (points.length > 0) {
    const sourcePoint = points[0];
    const drawId = getDrawId(sourcePoint);

    // 传入相同 id 时先移除旧元素，实现按 id 更新
    if (idx !== 'Marker') removeDrawOverlayById(drawId);

    switch (idx) {
      case 'Polygon':
        await drawPolygon(points, zhuanzhu, drawId);
        break;
      case 'Polyline':
        await drawPolyline(points, zhuanzhu, drawId);
        break;
      case 'Circle':
        await drawCircle(points, zhuanzhu, drawId);
        break;
      case 'Rectangle':
        await drawRectangle(points, zhuanzhu, drawId);
        break;
      case 'Marker':
        await drawMarkers(points, zhuanzhu);
        break;
      case 'Info':
        await drawInfo(points, zhuanzhu, drawId);
        break;
    }
    return;
  }

  await enableInteractiveDraw(idx as DrawType);
};

/** 历史点数据可能是 PointData、坐标数组或 "lng,lat" 字符串 */
type LegacyPointInput = PointData | string | number | Array<string | number>;
/** 旧圆形写法：[中心点, 半径]，半径可能是数字或数字字符串 */
type LegacyDrawPoint = LegacyPointInput | [LegacyPointInput, string | number];

/**
 * 把所有要素的点位统一转换为 PointData[]。
 * 圆形额外识别 [center, radius]：center 支持 [lat,lng] / [lng,lat] / "lng,lat" / PointData，radius 支持字符串数字。
 */
const normalizeDrawPoints = (points: LegacyDrawPoint[], isCircle: boolean = false): PointData[] => {
  if (!points?.length) return [];

  const radius = points[1];
  if (isCircle && points.length === 2 && isRadiusValue(radius)) {
    const center = toPointData(points[0] as LegacyPointInput, true);
    return [{ ...center, radius: Number(radius) }];
  }

  return points.map((point) => toPointData(point as LegacyPointInput));
};

/** 判断是否为有效半径（数字或数字字符串） */
const isRadiusValue = (value: unknown): value is string | number => {
  if (typeof value === 'number') return !Number.isNaN(value);
  if (typeof value === 'string') return value.trim() !== '' && !Number.isNaN(Number(value));
  return false;
};

/**
 * 历史点数据转 PointData。
 * swapArray=true 时按 [lat,lng] 解析数组，兼容旧圆形中心点写法。
 */
const toPointData = (point: LegacyPointInput, swapArray: boolean = false): PointData => {
  if (Array.isArray(point)) {
    const [first, second] = point;
    return swapArray
      ? { lng: Number(second), lat: Number(first) }
      : { lng: Number(first), lat: Number(second) };
  }
  if (typeof point === 'string') {
    const [lng, lat] = point.split(',');
    return { lng: Number(lng), lat: Number(lat) };
  }
  if (typeof point === 'number') return { lng: point, lat: point };
  return point;
};

/**
 * 收集当前所有绘制元素。
 * 优先使用 ID 注册表和内部集合，避免把轨迹播放等非当前绘制的覆盖物也算进来；
 * 历史遗留元素未登记时再回退到 getAllOverlays。
 */
const collectCurrentDrawElements = (): any[] => {
  const elements = [...drawOverlayMap.values(), ...cleanupResources.markers, ...cleanupResources.overlays];
  const uniqueElements = Array.from(new Set(elements)).filter(Boolean);
  if (uniqueElements.length) return uniqueElements;
  return mapInstance?.getAllOverlays?.() || [];
};

/** 独立聚焦：显示当前所有绘制元素，与 startDraw 的 zhuanzhu 参数使用同一套 setFitView */
const fitAllDrawElements = (): void => {
  if (!mapInstance?.setFitView) return;
  const elements = collectCurrentDrawElements();
  if (!elements.length) return;
  mapInstance.setFitView(elements);
};

/** 业务侧调用的 zhuanzhu：绘制完成后可再次调用，重新缩放到全部元素 */
const zhuanzhu = fitAllDrawElements;

const samplePoints = <T = any,>(points: T[], maxPoints: number): T[] => {
  if (points.length <= maxPoints) return points;
  const step = Math.floor(points.length / maxPoints);
  const result: T[] = [];
  for (let i = 0; i < points.length; i += step) {
    result.push(points[i]);
  }
  if (result[result.length - 1] !== points[points.length - 1]) {
    result.push(points[points.length - 1]);
  }
  return result;
};

// 🔴 修改2：绘制多边形 - 添加 yieldControl
// drawId 会同时写入 overlay._drawId 与 extData.drawId，cb 回调第二个参数也为该 ID
const drawPolygon = async (points: PointData[], zhuanzhu: boolean = true, drawId: string = generateDrawId()): Promise<any> => {
  if (points.length < 3) {
    console.error('多边形需要至少3个点');
    return;
  }

  await yieldControl('message');

  const sampledPoints = points.length > props.maxPoints ? samplePoints(points, props.maxPoints) : points;
  const path = sampledPoints.map((p) => [Number(p.lng), Number(p.lat)]);
  const firstPoint = points[0];
  const color = firstPoint?.color || 'red';
  const fillColor = firstPoint?.fillColor || 'red';
  const fillOpacity = firstPoint?.fillOpacity || 0.3;

  const polygon = new AMap.Polygon({
    path: path,
    strokeColor: color,
    strokeWeight: 2,
    strokeOpacity: 0.8,
    fillColor: fillColor,
    fillOpacity: fillOpacity,
    zIndex: 50,
    extData: buildExtDataWithDrawId(firstPoint?.extData, drawId)
  });

  attachDrawId(polygon, firstPoint, drawId, firstPoint?.extData);
  mapInstance.add(polygon);
  attachClickCallback(polygon, firstPoint, drawId);
  if (zhuanzhu) mapInstance.setFitView([polygon]);

  if (layerGroup) {
    layerGroup.push(polygon);
  } else {
    layerGroup = [polygon];
  }
  overlays.push(polygon);
  cleanupResources.overlays.push(polygon);
  registerDrawOverlay(polygon, drawId);
  return polygon;
};

// 🔴 修改3：绘制折线 - 添加 yieldControl
// 与多边形一致：登记 ID、合并 extData、绑定带 ID 的点击回调
const drawPolyline = async (points: PointData[], zhuanzhu: boolean = true, drawId: string = generateDrawId()): Promise<any> => {
  if (points.length < 2) {
    console.error('折线需要至少2个点');
    return;
  }

  await yieldControl('message');

  const sampledPoints = points.length > props.maxPoints ? samplePoints(points, props.maxPoints) : points;
  const path = sampledPoints.map((p) => [Number(p.lng), Number(p.lat)]);
  const firstPoint = points[0];
  const color = firstPoint?.color || 'red';

  const polyline = new AMap.Polyline({
    path: path,
    strokeColor: color,
    strokeWeight: 3,
    strokeOpacity: 0.8,
    lineJoin: 'round',
    zIndex: 50,
    extData: buildExtDataWithDrawId(firstPoint?.extData, drawId)
  });

  attachDrawId(polyline, firstPoint, drawId, firstPoint?.extData);
  attachClickCallback(polyline, firstPoint, drawId);
  mapInstance.add(polyline);
  if (zhuanzhu) mapInstance.setFitView([polyline]);

  if (layerGroup) {
    layerGroup.push(polyline);
  } else {
    layerGroup = [polyline];
  }
  overlays.push(polyline);
  cleanupResources.overlays.push(polyline);
  registerDrawOverlay(polyline, drawId);
  return polyline;
};

// 🔴 修改4：绘制圆形 - 添加 yieldControl
// 圆心数据中的 id/drawId 作为元素 ID；center 改回 PointData 的 lng/lat 语义
const drawCircle = async (points: PointData[], zhuanzhu: boolean = true, drawId: string = generateDrawId()): Promise<any> => {
  const center = points?.[0];
  const radius = Number(center?.radius);
  if (!center || Number.isNaN(radius)) {
    console.error('圆形需要中心点，并在 points[0].radius 中提供有效半径');
    return;
  }

  await yieldControl('message');

  const circle = new AMap.Circle({
    center: [Number(center.lng), Number(center.lat)],
    radius: radius,
    strokeColor: center.color || 'red',
    strokeWeight: 2,
    strokeOpacity: 0.8,
    fillColor: center.fillColor || center.color || 'red',
    fillOpacity: center.fillOpacity || 0.2,
    zIndex: 50,
    extData: buildExtDataWithDrawId(center.extData, drawId)
  });

  attachDrawId(circle, center, drawId, center.extData);
  attachClickCallback(circle, center, drawId);
  mapInstance.add(circle);
  if (zhuanzhu) mapInstance.setFitView([circle]);

  if (layerGroup) {
    layerGroup.push(circle);
  } else {
    layerGroup = [circle];
  }
  overlays.push(circle);
  cleanupResources.overlays.push(circle);
  registerDrawOverlay(circle, drawId);
  return circle;
};

// 🔴 修改5：绘制矩形 - 添加 yieldControl
// 矩形同样写入 ID，便于后续按 ID 更新边界或单独删除
const drawRectangle = async (points: PointData[], zhuanzhu: boolean = true, drawId: string = generateDrawId()): Promise<any> => {
  if (points.length < 2) {
    console.error('矩形需要至少2个点');
    return;
  }

  await yieldControl('message');

  const path = points.map((item): [number, number] => [Number(item.lng), Number(item.lat)]);
  const firstPoint = points[0];
  const bounds = new AMap.Bounds(new AMap.LngLat(path[0][0], path[0][1]), new AMap.LngLat(path[1][0], path[1][1]));

  const rectangle = new AMap.Rectangle({
    bounds: bounds,
    strokeColor: firstPoint?.color || 'red',
    strokeWeight: 2,
    strokeOpacity: 0.8,
    fillColor: firstPoint?.fillColor || firstPoint?.color || 'red',
    fillOpacity: firstPoint?.fillOpacity || 0.2,
    zIndex: 50,
    extData: buildExtDataWithDrawId(firstPoint?.extData, drawId)
  });

  attachDrawId(rectangle, firstPoint, drawId, firstPoint?.extData);
  attachClickCallback(rectangle, firstPoint, drawId);
  mapInstance.add(rectangle);
  if (zhuanzhu) mapInstance.setFitView([rectangle]);

  if (layerGroup) {
    layerGroup.push(rectangle);
  } else {
    layerGroup = [rectangle];
  }
  overlays.push(rectangle);
  cleanupResources.overlays.push(rectangle);
  registerDrawOverlay(rectangle, drawId);
  return rectangle;
};

// 🔴 修改6：分批绘制标记点 - 使用 setTimeout 让出主线程
// 每个 Marker 独立生成/复用 ID；先移除同 ID 旧 Marker，再绘制新 Marker
const drawMarkers = async (points: PointData[], zhuanzhu: boolean = true): Promise<void> => {
  const drawOne = (point: PointData) => {
    const pointDrawId = getDrawId(point);
    removeDrawOverlayById(pointDrawId);
    const marker = drawMarker(point, pointDrawId);
    if (marker) {
      cleanupResources.markers.push(marker);
      registerDrawOverlay(marker, pointDrawId);
    }
  };

  const totalPoints = points.length;

  if (totalPoints > props.batchSize) {
    const batchSize = props.batchSize;
    const totalBatches = Math.ceil(totalPoints / batchSize);
    let completedBatches = 0;

    for (let i = 0; i < totalBatches; i++) {
      const start = i * batchSize;
      const end = Math.min(start + batchSize, totalPoints);
      const batch = points.slice(start, end);

      // ✅ 使用 setTimeout 让出主线程
      await new Promise((resolve) => {
        setTimeout(() => {
          batch.forEach(drawOne);
          completedBatches++;
          const progress = Math.round((completedBatches / totalBatches) * 100);
          loadingProgress.value = progress;
          emits('loadProgress', progress);

          resolve(true);
        }, 0);
      });

      // ✅ 每批处理后让出主线程
      await yieldControl('message');

      if (completedBatches === totalBatches) {
        if (cleanupResources.markers.length > 0 && zhuanzhu) {
          mapInstance.setFitView(cleanupResources.markers);
        }
      }
    }
  } else {
    points.forEach(drawOne);
    if (cleanupResources.markers.length > 0 && zhuanzhu) {
      mapInstance.setFitView(cleanupResources.markers);
    }
  }
};

/** 信息窗：也会把 ID 写入点数据，便于调用方在 popup/回调中关联具体元素 */
const drawInfo = async (points: PointData[], zhuanzhu: boolean = true, drawId: string = generateDrawId()): Promise<void> => {
  clearMarkers();
  const point: PointData = { ...points[0], id: drawId, drawId };
  const position = [point.lng, point.lat];
  mapInstance.setCenter(position);
  const offset = point.offset || [0, -30];
  if (point.popup) {
    const infoStatus = point.popup;
    const isPromise = infoStatus instanceof Promise;
    if (isPromise) {
      infoStatus.then((res) => {
        const infoWindow = new AMap.InfoWindow({
          content: res,
          offset: new AMap.Pixel(...offset)
        });
        infoWindow.open(mapInstance, position);
        cleanupResources.infoWindows.push(infoWindow);
      });
    } else {
      const infoWindow = new AMap.InfoWindow({
        content: point.popup,
        offset: new AMap.Pixel(...offset)
      });
      infoWindow.open(mapInstance, position);
      cleanupResources.infoWindows.push(infoWindow);
    }
  }
};

/**
 * 创建单个 Marker：ID 写入 marker 与 extData，点击回调收到 (point, drawId)。
 * clickMove 默认 true，点击时移动/缩放地图；传 false 时只触发 cb 和 popup。
 */
const drawMarker = (point: PointData, drawId: string = generateDrawId()): any => {
  const markerPoint: PointData = { ...point, id: drawId, drawId };
  const position = [point.lng, point.lat];
  let content = point.txt || '';
  if (point.class || point.style) {
    content = `<div class="${point.class}" style="${point.style}">${content}</div>`;
  }

  const marker = new AMap.Marker({
    position: position,
    content: content || undefined,
    title: point.txt || '',
    offset: new AMap.Pixel(-12, -12),
    extData: buildExtDataWithDrawId(point.extData, drawId)
  });
  attachDrawId(marker, point, drawId, point.extData);

  const clickHandler = (e: any) => {
    // clickMove=false 时只触发业务回调/弹窗，不改地图视野；默认保持原有移动+缩放行为
    if (point.clickMove !== false) {
      mapInstance.setCenter(e.target.getPosition());
      const nowZoom = mapInstance?.getZoom();
      if (point.zoom != false) mapInstance.setZoom(nowZoom > 16 ? nowZoom : 16);
    }
    if (point.cb) {
      point.cb({ ...markerPoint, lat: e?.lnglat?.lat ?? point.lat, lng: e?.lnglat?.lng ?? point.lng }, drawId);
    }
    if (typeof point.popup === 'function') {
      const infoStatus = point.popup(markerPoint);
      if (!infoStatus) return;
      const isPromise = infoStatus instanceof Promise;
      if (isPromise) {
        infoStatus.then((res) => {
          const infoWindow = new AMap.InfoWindow({
            content: res,
            offset: new AMap.Pixel(0, -30)
          });
          infoWindow.open(mapInstance, position);
          cleanupResources.infoWindows.push(infoWindow);
        });
      } else {
        const infoWindow = new AMap.InfoWindow({
          content: infoStatus,
          offset: new AMap.Pixel(0, -30)
        });
        infoWindow.open(mapInstance, position);
        cleanupResources.infoWindows.push(infoWindow);
      }
    }
  };

  marker.on('click', clickHandler);
  cleanupResources.eventHandlers.push({ type: 'click', handler: clickHandler, drawId });

  mapInstance.add(marker);

  return marker;
};

const enableInteractiveDraw = async (type: DrawType): Promise<void> => {
  if (!drawPlugin) {
    drawPlugin = new AMap.MouseTool(mapInstance);
    cleanupResources.drawPlugin = drawPlugin;
  }
  drawType.value = type;
  mapInstance.setDefaultCursor('crosshair');
  drawPlugin.close();

  switch (type) {
    case 'Marker':
      drawPlugin.marker({});
      break;
    case 'Polyline':
      drawPlugin.polyline({
        strokeColor: '#3366FF',
        strokeWeight: 3,
        strokeOpacity: 0.8
      });
      break;
    case 'Polygon':
      drawPlugin.polygon({
        strokeColor: '#3366FF',
        strokeWeight: 2,
        strokeOpacity: 0.8,
        fillColor: '#3366FF',
        fillOpacity: 0.3
      });
      break;
    case 'Circle':
      drawPlugin.circle({
        strokeColor: '#3366FF',
        strokeWeight: 2,
        strokeOpacity: 0.8,
        fillColor: '#3366FF',
        fillOpacity: 0.2
      });
      break;
    case 'Rectangle':
      drawPlugin.rectangle({
        strokeColor: '#3366FF',
        strokeWeight: 2,
        strokeOpacity: 0.8,
        fillColor: '#3366FF',
        fillOpacity: 0.2,
        extData: { flag: 1 }
      });
      break;
  }

  // 交互式绘制完成后：生成 ID、登记元素，并把 ID 回传给调用方
  const drawHandler = (event: any) => {
    const obj = event.obj;
    const drawId = getDrawId(obj);
    attachDrawId(obj, obj, drawId, obj?._opts?.extData);
    mapInstance.setDefaultCursor('default');
    if (layerGroup) {
      layerGroup.push(obj);
    } else {
      layerGroup = [obj];
    }
    overlays.push(obj);
    cleanupResources.overlays.push(obj);
    registerDrawOverlay(obj, drawId);

    let latlng: DrawCoordinatesResult | [number, number] | null = null;
    const dtype: string = drawType.value || obj.CLASS_NAME;
    switch (dtype) {
      case 'AMap.Polygon':
      case 'Polygon':
      case 'Overlay.Polygon':
        latlng = getPolygonCoordinates(obj);
        break;
      case 'Polyline':
      case 'AMap.Polyline':
      case 'Overlay.Polyline':
        latlng = getPolylineCoordinates(obj);
        break;
      case 'Circle':
      case 'AMap.Circle':
        latlng = getCircleCoordinates(obj);
        break;
      case 'Rectangle':
      case 'AMap.Rectangle':
        latlng = getRectangleCoordinates(obj);
        break;
      case 'Marker':
      case 'AMap.Marker':
        latlng = getMarkerCoordinates(obj);
        break;
    }
    // 兼容旧监听：ID 既挂在结果对象上，也作为 emit 第二个参数传出
    if (latlng && typeof latlng === 'object' && !Array.isArray(latlng)) {
      (latlng as DrawCoordinatesResult & { id?: string; drawId?: string }).id = drawId;
      (latlng as DrawCoordinatesResult & { id?: string; drawId?: string }).drawId = drawId;
    }

    emits('drawCreatedBack', latlng, drawId);
    drawPlugin.close();
  };

  drawPlugin.on('draw', drawHandler);
  cleanupResources.eventHandlers.push({ type: 'draw', handler: drawHandler });
};

// ==================== 坐标提取函数 ====================

const getPolygonCoordinates = (polygon: any): DrawCoordinatesResult | null => {
  if (!polygon || !polygon.getPath) {
    console.error('无效的多边形对象');
    return null;
  }
  if (polygon.w?.extData?.flag == 1) {
    return getRectangleCoordinates(polygon);
  }
  try {
    const path = polygon.getPath();
    if (!Array.isArray(path)) {
      return null;
    }
    const coordinates = path
      .map((point: any): [number, number] => {
        if (Array.isArray(point)) {
          return [point[0], point[1]];
        } else if (point && typeof point === 'object') {
          return [point.lng || point.lon || 0, point.lat || 0];
        }
        return [0, 0];
      })
      .filter((coord: [number, number]) => !isNaN(coord[0]) && !isNaN(coord[1]));
    const area = calculatePolygonArea(coordinates);
    return {
      polygon: coordinates.map((item) => ({ lat: item[1], lng: item[0] })),
      sum: area.toFixed(2),
      len: area.toFixed(2),
      type: 'polygon'
    };
  } catch (error) {
    console.error('获取多边形坐标失败:', error);
    return null;
  }
};

const calculateDistance = (lng1: number, lat1: number, lng2: number, lat2: number): number => {
  const R = 6378137;
  const radLat1 = (lat1 * Math.PI) / 180;
  const radLat2 = (lat2 * Math.PI) / 180;
  const a = radLat1 - radLat2;
  const b = ((lng1 - lng2) * Math.PI) / 180;
  const s = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin(a / 2), 2) + Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(b / 2), 2)));
  return s * R;
};

const calculatePolygonArea = (coordinates: Array<[number, number]>): number => {
  if (coordinates.length < 3) return 0;
  const closedCoords = [...coordinates];
  if (closedCoords[0][0] !== closedCoords[closedCoords.length - 1][0] || closedCoords[0][1] !== closedCoords[closedCoords.length - 1][1]) {
    closedCoords.push([closedCoords[0][0], closedCoords[0][1]]);
  }
  let area = 0;
  const len = closedCoords.length;
  for (let i = 0; i < len; i++) {
    const j = (i + 1) % len;
    const xi = (closedCoords[i][0] * Math.PI) / 180;
    const xj = (closedCoords[j][0] * Math.PI) / 180;
    const yi = (closedCoords[i][1] * Math.PI) / 180;
    const yj = (closedCoords[j][1] * Math.PI) / 180;
    area += (xj - xi) * (2 + Math.sin(yi) + Math.sin(yj));
  }
  const R = 6378137;
  area = Math.abs((area * R * R) / 2.0);
  return area;
};

const calculatePolylineLength = (coordinates: Array<{ lat: number; lng: number }>): number[] => {
  if (coordinates.length < 2) return [0];
  const lengthArr = [0];
  let length = 0;
  for (let i = 1; i < coordinates.length; i++) {
    const { lng: lng1, lat: lat1 } = coordinates[i - 1];
    const { lng: lng2, lat: lat2 } = coordinates[i];
    length += calculateDistance(lng1, lat1, lng2, lat2);
    lengthArr.push(length);
  }
  return lengthArr;
};

const getPolylineCoordinates = (polyline: any): DrawCoordinatesResult | null => {
  if (!polyline || !polyline.getPath) {
    console.error('无效的折线对象');
    return null;
  }
  try {
    const path = polyline.getPath();
    if (!Array.isArray(path)) {
      return null;
    }
    const coordinates = path
      .map((point: any): { lat: number; lng: number } => {
        if (Array.isArray(point)) {
          return { lng: point[0], lat: point[1] };
        } else if (point && typeof point === 'object') {
          return { lng: point.lng || point.lon || 0, lat: point.lat || 0 };
        }
        return { lat: 0, lng: 0 };
      })
      .filter((coord: { lat: number; lng: number }) => !isNaN(coord.lat) && !isNaN(coord.lng));
    let length: number[] = [];
    if (coordinates.length >= 2) {
      length = calculatePolylineLength(coordinates);
    }
    return {
      polygon: coordinates,
      len: length,
      type: 'polyline'
    };
  } catch (error) {
    console.error('获取折线坐标失败:', error);
    return null;
  }
};

const getCircleCoordinates = (circle: any): DrawCoordinatesResult | null => {
  if (!circle || !circle.getCenter || !circle.getRadius) {
    console.error('无效的圆形对象');
    return null;
  }
  try {
    const center = circle.getCenter();
    const radius = circle.getRadius();
    const centerCoords: [number, number] = [center.lng || center.lon || 0, center.lat || 0];
    return {
      polygon: {
        center: {
          lat: centerCoords[1],
          lng: centerCoords[0]
        },
        radius
      },
      type: 'circle'
    };
  } catch (error) {
    console.error('获取圆形坐标失败:', error);
    return null;
  }
};

const getRectangleCoordinates = (rectangle: any): DrawCoordinatesResult | null => {
  if (!rectangle || !rectangle.getBounds) {
    console.error('无效的矩形对象');
    return null;
  }
  try {
    const bounds = rectangle.getBounds();
    const southwest = bounds.getSouthWest();
    const northeast = bounds.getNorthEast();
    const swCoords: [number, number] = [southwest.lng || southwest.lon || 0, southwest.lat || 0];
    const neCoords: [number, number] = [northeast.lng || northeast.lon || 0, northeast.lat || 0];
    const width = calculateDistance(swCoords[0], swCoords[1], neCoords[0], swCoords[1]);
    const height = calculateDistance(swCoords[0], swCoords[1], swCoords[0], neCoords[1]);
    const area = width * height;
    return {
      polygon: {
        topLeft: {
          lat: swCoords[1],
          lng: swCoords[0]
        },
        bottomRight: {
          lat: neCoords[1],
          lng: neCoords[0]
        }
      },
      sum: area.toFixed(2),
      len: area.toFixed(2),
      type: 'rectangle'
    };
  } catch (error) {
    console.error('获取矩形坐标失败:', error);
    return {
      polygon: {
        topLeft: {
          lat: 0,
          lng: 0
        },
        bottomRight: {
          lat: 0,
          lng: 0
        }
      },
      sum: (0).toFixed(2),
      len: (0).toFixed(2),
      type: 'rectangle'
    };
  }
};

const getMarkerCoordinates = (marker: any): [number, number] => {
  if (!marker || !marker.getPosition) {
    console.error('无效的标记对象');
    return [0, 0];
  }
  try {
    const position = marker.getPosition();
    const coords: [number, number] = [position.lng || position.lon || 0, position.lat || 0];
    return coords;
  } catch (error) {
    console.error('获取标记点坐标失败:', error);
    return [0, 0];
  }
};

/** 清空 Marker 时走 detachOverlay，确保 ID 映射和事件回调同步清理 */
const clearMarkers = () => {
  [...cleanupResources.markers].forEach((marker) => detachOverlay(marker));
  cleanupResources.markers = [];
};

/** 清空覆盖物时同样通过 detachOverlay 统一移除，避免 ID 映射残留 */
const clearOverlays = () => {
  [...cleanupResources.overlays].forEach((overlay) => detachOverlay(overlay));
  cleanupResources.overlays = [];
  cleanupResources.layerGroup = null;
  layerGroup = null;
};

// ==================== Watches ====================

watch(
  () => props.showGrid,
  () => {
    initPl();
  },
  {
    immediate: true
  }
);

watch(
  () => props.showMarkers,
  () => {
    playbackOptions.value.showMarkers = props.showMarkers;
  },
  {
    immediate: true
  }
);

watch(
  () => trackSegments.value,
  (newVal, oldVal) => {
    if (oldVal && newVal !== oldVal) {
      if (hook.value) {
        hook.value.clearLayers();
      }
    }
  }
);

// ==================== 🔴 修改7：轨迹回放相关函数（使用 MessageChannel 让出主线程） ====================

const loadTrackData = async (data: TrackSegmentInput[]): Promise<void> => {
  try {
    // 显示加载状态
    isLoading.value = true;
    loadingText.value = '正在加载轨迹数据...';
    loadingProgress.value = 0;
    showProgress.value = true;

    // ✅ 使用 MessageChannel 让出主线程
    await yieldControl('message');

    await getMapInstance();

    // 更新数据（归一化补全 id/name）
    trackSegments.value = normalizeSegments(data);
    loadingProgress.value = 30;
    loadingText.value = '正在更新轨迹数据...';

    // ✅ 再次让出主线程
    await yieldControl('message');

    // 判断是否已初始化
    if (isHookInitialized && hook.value) {
      // 复用现有实例，只更新数据
      loadingText.value = '正在更新轨迹...';
      loadingProgress.value = 50;

      await yieldControl('message');

      // 直接调用 loadTrackData 更新数据
      await hook.value.loadTrackData(trackSegments.value);

      loadingProgress.value = 90;
      loadingText.value = '更新完成...';
    } else {
      // 首次创建
      loadingText.value = '正在初始化轨迹回放...';
      loadingProgress.value = 50;

      await yieldControl('message');

      hook.value = useTrackPlayback(mapInstance, [], playbackOptions.value);
      await hook.value.loadTrackData(trackSegments.value);
      hook.value.updateDrawLineCount();
      cleanupResources.hook = hook.value;
      isHookInitialized = true;

      loadingProgress.value = 70;
      loadingText.value = '正在初始化...';

      await yieldControl('message');

      // 初始化
      await hook.value.init();
    }

    showPlayback.value = true;
    loadingProgress.value = 100;

    // ✅ 使用 setTimeout 确保 UI 更新完成
    await yieldControl('timeout');

    isLoading.value = false;
    showProgress.value = false;

    emits('loadProgress', 100);
    console.log('轨迹数据加载完成');
  } catch (e) {
    console.error('加载轨迹数据失败:', e);
    isLoading.value = false;
    showProgress.value = false;
  }
};

// 🔴 修改8：批量加载轨迹数据
const loadBatchTrackData = async (dataArray: TrackSegmentInput[][]): Promise<void> => {
  try {
    isLoading.value = true;
    loadingText.value = '正在批量加载轨迹数据...';
    loadingProgress.value = 0;
    showProgress.value = true;

    await yieldControl('message');
    await getMapInstance();

    // 合并所有批次数据
    const merged: TrackSegmentInput[] = [];
    const totalBatches = dataArray.length;
    let completedBatches = 0;

    for (const batch of dataArray) {
      merged.push(...batch);
      completedBatches++;
      loadingProgress.value = Math.round((completedBatches / totalBatches) * 50);
      loadingText.value = `正在加载批次 ${completedBatches}/${totalBatches}...`;

      // ✅ 每批处理后让出主线程
      await yieldControl('message');
    }

    // 归一化补全 id/name
    const allData: TrackSegment[] = normalizeSegments(merged);

    // 加载合并后的数据
    loadingProgress.value = 60;
    loadingText.value = '正在处理轨迹数据...';
    await yieldControl('message');

    trackSegments.value = allData;
    loadingProgress.value = 70;
    await yieldControl('message');

    // 判断是否已初始化
    if (isHookInitialized && hook.value) {
      await hook.value.loadTrackData(trackSegments.value);
    } else {
      hook.value = useTrackPlayback(mapInstance, trackSegments.value, playbackOptions.value);
      hook.value.drawLineCount = 0;
      cleanupResources.hook = hook.value;
      isHookInitialized = true;
      await hook.value.init();
    }

    showPlayback.value = true;
    loadingProgress.value = 100;

    await yieldControl('timeout');

    isLoading.value = false;
    showProgress.value = false;

    emits('loadProgress', 100);
    console.log('批量轨迹数据加载完成');
  } catch (e) {
    console.error('批量加载轨迹数据失败:', e);
    isLoading.value = false;
    showProgress.value = false;
  }
};

const closeTrackData = () => {
  if (hook.value) {
    try {
      hook.value.clearLayers();
      hook.value.pause();
      if (hook.value.currentSegmentIndex) {
        hook.value.currentSegmentIndex.value = 0;
      }
      if (hook.value.currentPointIndex) {
        hook.value.currentPointIndex.value = 0;
      }
    } catch (e) {
      console.warn('清理轨迹图层失败:', e);
    }
  }
  showPlayback.value = false;
};

const resetTrackData = () => {
  if (hook.value) {
    try {
      hook.value.clearLayers();
      hook.value.pause();
      if (hook.value.currentSegmentIndex) {
        hook.value.currentSegmentIndex.value = 0;
      }
      if (hook.value.currentPointIndex) {
        hook.value.currentPointIndex.value = 0;
      }
      trackSegments.value = [];
      hook.value.loadTrackData([]);
    } catch (e) {
      console.warn('重置轨迹数据失败:', e);
    }
  }
  showPlayback.value = false;
};

const togglePlaybackWrapper = () => {
  hook.value?.togglePlay();
};

const resetPlaybackWrapper = () => {
  hook.value?.reset();
};

const setPlaybackSpeedWrapper = (speed: number) => {
  hook.value?.setSpeed(speed);
};

const seekToPointWrapper = (segmentIndex: number, pointIndex: number) => {
  hook.value?.seekTo(segmentIndex, pointIndex);
};

const selectSegment = (index: number) => {
  if (hook.value) {
    hook.value.currentSegmentIndex.value = index;
    hook.value.currentPointIndex.value = 0;
    hook.value.drawTrackLine();
  }
};

const previousPoint = () => {
  const playbackHook = hook.value;
  if (playbackHook && playbackHook.currentPointIndex.value > 0) {
    playbackHook.currentPointIndex.value--;
    seekToPointWrapper(playbackHook.currentSegmentIndex.value, playbackHook.currentPointIndex.value);
  }
};

const nextPoint = () => {
  const playbackHook = hook.value;
  if (
    playbackHook &&
    playbackHook.currentSegment.value &&
    playbackHook.currentPointIndex.value < playbackHook.currentSegment.value.points.length - 1
  ) {
    playbackHook.currentPointIndex.value++;
    seekToPointWrapper(playbackHook.currentSegmentIndex.value, playbackHook.currentPointIndex.value);
  }
};

// ==================== 模板使用的回放状态（解包 ref） ====================

const isPlaying = computed<boolean>(() => hook.value?.isPlaying ?? false);
const currentSegmentIndex = computed<number>(() => hook.value?.currentSegmentIndex ?? 0);
const currentPointIndex = computed<number>(() => hook.value?.currentPointIndex ?? 0);
const playbackSpeed = computed<number>(() => hook.value?.speed ?? 1);
const currentSegment = computed<TrackSegment | null>(() => hook.value?.currentSegment ?? null);
const currentPoint = computed<TrackPoint | null>(() => hook.value?.currentPoint ?? null);
const playbackProgress = computed<number>(() => hook.value?.progress ?? 0);
const totalDistance = computed<number>(() => hook.value?.totalDistance ?? 0);
const traveledDistance = computed<number>(() => hook.value?.traveledDistance ?? 0);

const updatePlaybackOptions = (newOptions: Partial<PlaybackOptions>) => {
  const updatedOptions = {
    ...playbackOptions.value,
    ...newOptions
  };
  playbackOptions.value = updatedOptions;
  if (newOptions.showTrack !== undefined || typeof newOptions.showMarkers !== 'undefined') {
    hook.value?.drawTrackLine(updatedOptions);
  }
  emits('playbackOptionsUpdated', updatedOptions);
};

const clickMarker = (marker: any) => {
  if (!marker) return;
  marker.emit('click', {
    target: {
      getPosition: marker.getPosition,
      _position: marker.getPosition()
    }
  });
};

// ==================== 生命周期 ====================

const listenDoc = useListenDomChange((_mutationList: MutationRecord[]) => {
  computedHeight();
});

const computedHeight = (): void => {
  const { height } = getRemainingHeight(props.baseClass, ['.mapContainer']);
  heightInner.value = props.height ?? height + 'px';
  // console.log(heightInner.value);
  if (mapInstance && typeof mapInstance.resize === 'function') {
    mapInstance.resize();
  }
};

onMounted(async () => {
  createMap(mapId.value, props.center);
  computedHeight();
  await loadImages();
  listenDoc.listen('.mapContainer');
});

onBeforeUnmount(() => {
  isComponentUnmounted = true;

  if (hook.value) {
    try {
      hook.value.clearLayers();
      hook.value.pause();
    } catch (e) {
      console.warn('清理 hook 失败:', e);
    }
  }

  destroyMap();
});

// ==================== 暴露方法 ====================

// 暴露绘制元素 ID 相关能力：removeDrawById / getDrawOverlay / getDrawId
// 业务侧可在 cb 中拿到 drawId，再调用 removeDrawById 删除指定元素
// zhuanzhu 用于绘制后重新聚焦当前所有元素，等价于 startDraw 的 zhuanzhu=true
defineExpose({
  loadTrackData,
  loadBatchTrackData,
  togglePlayback: togglePlaybackWrapper,
  resetPlayback: resetPlaybackWrapper,
  setPlaybackSpeed: setPlaybackSpeedWrapper,
  seekToPoint: seekToPointWrapper,
  playTrack: hook.value?.play,
  pauseTrack: hook.value?.pause,
  map: mapInstance,
  drawControl: drawControl,
  initDrawCtrl,
  startDraw,
  stopDraw,
  zhuanzhu,
  removeDrawById: removeDrawOverlayById,
  getDrawOverlay: getDrawOverlayById,
  getDrawId,
  closeTrackData,
  resetTrackData,
  getMarkers: () => cleanupResources.markers,
  clickMarker,
  destroyMap,
  cleanup: cleanupAllResources,
  isLoading,
  hook,
  yieldControl,
  gcj02towgs84,
  wgs84ToGcj02,
  $el: mapContainer,
  calculatePolygonArea
});
</script>

<style scoped lang="scss">
/* ==================== 加载样式 ==================== */
.loading-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.85);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}

.loading-content {
  background: white;
  padding: 40px 50px;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  text-align: center;
  min-width: 300px;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e8e8e8;
  border-top: 4px solid #1890ff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

.loading-text {
  font-size: 16px;
  color: #333;
  margin-bottom: 16px;
}

.loading-progress {
  width: 100%;
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
  position: relative;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #1890ff, #52c41a);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.progress-text {
  position: absolute;
  right: 0;
  top: -20px;
  font-size: 12px;
  color: #666;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

/* ==================== 原有样式 ==================== */
.playback-control-container {
  position: absolute;
  top: 70px;
  right: 20px;
  z-index: 1000;
  border-radius: 10px;
  //background: linear-gradient(5deg, rgba(96, 142, 191, 0) 0%, rgba(82, 143, 204, 0.35) 100%);
  background: linear-gradient(180deg, rgba(194, 222, 255, 1) 0%, rgba(255, 255, 255, 1) 59.72%);
}

:deep(.leaflet-popup-content) {
  margin: 0 !important;
  width: 500px !important;
  padding: 10px !important;
}

.mapContainer {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  .top-com {
    position: absolute;
    top: 10px;
    z-index: 410;
  }

  .left-com {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    width: 0;
  }
  .right-com {
    position: absolute;
    top: 0;
    right: 0;
    width: 0;
  }

  .right-bottom-com {
    position: absolute;
    bottom: 0;
    right: 0;
  }
  .left-bottom-com {
    position: absolute;
    bottom: 0;
    left: 0;
  }
  .lnglatSearch {
    position: absolute;
    top: 10px;
    right: 20px;
    z-index: 410;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    left: 0;
  }
}

:deep(.leaflet-draw) {
  display: none;
}

:deep(.custom-cluster) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 50%;
  text-align: center;
  font-weight: bold;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 3px solid white;
}

:deep(.custom-cluster-small) {
  width: 40px;
  height: 40px;
  line-height: 34px;
  font-size: 14px;
}

:deep(.custom-cluster-medium) {
  width: 50px;
  height: 50px;
  line-height: 44px;
  font-size: 16px;
}

:deep(.custom-cluster-large) {
  width: 60px;
  height: 60px;
  line-height: 54px;
  font-size: 18px;
}

:deep(.custom-icon) {
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;

  &:hover {
    transform: scale(1.1);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  }
}

:deep(.leaflet-pm-toolbar) {
  display: none !important;

  .leaflet-buttons-control-button {
    background-color: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    margin: 2px;

    &:hover {
      background-color: #f0f0f0;
    }

    &.active {
      background-color: #3388ff;
      color: white;
      border-color: #3388ff;
    }
  }
}

:deep(.leaflet-pm-icon) {
  filter: brightness(0) saturate(100%) invert(39%) sepia(98%) saturate(7485%) hue-rotate(206deg) brightness(98%) contrast(101%);
}

:deep(.leaflet-pm-draggable) {
  cursor: move !important;
}

:deep(.amap-info-content) {
  padding: 0px !important;
  background: none !important;
}
</style>
