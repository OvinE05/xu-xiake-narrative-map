import type { ExpressionSpecification, SkySpecification, StyleSpecification } from 'maplibre-gl';

export type MapStyleVariant = 'antique-silk' | 'ming-woodblock' | 'yugong' | 'xiake';

/**
 * 生成 5° 经纬古舆图线网（不依赖外部瓦片，纯本地生成）
 */
export function buildGraticuleGeoJSON(): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (let lon = 70; lon <= 140; lon += 5) {
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, 15],
          [lon, 56],
        ],
      },
      properties: { kind: 'meridian', val: lon, major: lon % 10 === 0 ? 1 : 0 },
    });
  }
  for (let lat = 15; lat <= 55; lat += 5) {
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [70, lat],
          [140, lat],
        ],
      },
      properties: { kind: 'parallel', val: lat, major: lat % 10 === 0 ? 1 : 0 },
    });
  }
  return { type: 'FeatureCollection', features };
}

// 比照图沿用同一水系分级，保留《禹贡》与实勘图各自的纸色。
const silk = {
  sea: '#79b5ad', paper: '#FBEDD2', grid: '#829A94',
  coast: ['#95BFBA', '#6CA29F', '#547F80'], engraved: false,
  border: '#776445', borderOpacity: 0.28,
  casing: '#EAF4ED', river: '#287079', riverOpacity: 0.78,
  elevation: ['#F1E7CF', '#CADBC2', '#8CB9A7', '#729E99', '#E2DECC'],
  wash: 0.4, relief: 0.32, shadow: 'rgba(53,81,72,0.44)',
  highlight: 'rgba(255,249,226,0.58)', accent: 'rgba(75,100,88,0.22)',
  sky: {
    'sky-color': '#A5BEC9', 'horizon-color': '#EFE5D1', 'fog-color': '#E6DAC2',
    'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5,
    'fog-ground-blend': 0.4, 'atmosphere-blend': 0.48,
  },
};

const CARTOGRAPHY: Record<MapStyleVariant, typeof silk> = {
  'antique-silk': silk,
  'ming-woodblock': {
    sea: '#EEEAE1', paper: '#F7F3EA', grid: '#958F85',
    coast: ['#99958D', '#817D76', '#625E57'], engraved: true,
    border: '#67645E', borderOpacity: 0.35,
    casing: '#F8F6F0', river: '#434343', riverOpacity: 0.92,
    elevation: ['#FAF9F5', '#E3E2DF', '#C4C3C0', '#A4A3A1', '#E6E5E2'],
    wash: 0.44, relief: 0.41, shadow: 'rgba(44,44,44,0.48)',
    highlight: 'rgba(255,255,253,0.62)', accent: 'rgba(84,84,84,0.32)',
    sky: {
      'sky-color': '#D4D3D0', 'horizon-color': '#FAF8F1', 'fog-color': '#EBE8E2',
      'sky-horizon-blend': 0.68, 'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.33, 'atmosphere-blend': 0,
    },
  },
  yugong: {
    ...silk, sea: '#DFD6C4', paper: '#ECE3CE', grid: '#B3A48A',
    coast: ['#C9BCA4', '#B8A88D', '#9F8F76'], border: '#A49276',
    casing: '#CEC4B1', river: '#7D766B', riverOpacity: 0.48,
  },
  xiake: { ...silk, sea: '#CBD9DF', paper: '#E8E7D3', river: '#284966' },
};

export function getSkySpec(variant: MapStyleVariant): SkySpecification {
  return { ...CARTOGRAPHY[variant].sky };
}

export function createParchmentMapStyle(
  enableRelief = false,
  variant: MapStyleVariant = 'antique-silk'
): StyleSpecification {
  const theme = CARTOGRAPHY[variant];
  const atlas = variant === 'antique-silk' || variant === 'ming-woodblock';
  const [plain, foothill, mountain, ridge, summit] = theme.elevation;
  const sources: StyleSpecification['sources'] = {
    graticule: { type: 'geojson', data: buildGraticuleGeoJSON() },
    provinces: { type: 'geojson', data: '/data/atlas-provinces.geojson', tolerance: 0.18 },
    rivers: { type: 'geojson', data: atlas ? '/data/atlas-rivers.geojson' : '/data/china_rivers.geojson' },
  };
  if (enableRelief) {
    for (const id of ['relief-dem', 'terrain-dem']) {
      sources[id] = {
        type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 10,
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      };
    }
  }

  const layers: StyleSpecification['layers'] = [
    { id: 'background-sea', type: 'background', paint: { 'background-color': theme.sea } },
    {
      id: 'graticule-lines', type: 'line', source: 'graticule',
      paint: {
        'line-color': theme.grid, 'line-dasharray': [3, 4],
        'line-width': ['case', ['==', ['get', 'major'], 1], 0.8, 0.45],
        'line-opacity': 0.25,
      },
    },
  ];
  if (atlas) {
    sources.land = { type: 'geojson', data: '/data/atlas-land.geojson' };
    layers.push({ id: 'land-background', type: 'fill', source: 'land',
      paint: { 'fill-color': theme.engraved ? '#E5E1D8' : '#E4DDC8' } });
  }

  // 先绘波纹，再以不透明陆地盖住内陆省界上的波纹。
  ['outer', 'mid', 'inner'].forEach((band, i) => {
    layers.push({
      id: 'provinces-coast-ripple-' + band, type: 'line', source: 'provinces',
      // 海上界线是窄条形多边形。不可对它描宽边，否则尖角处会产生星芒。
      filter: ['!=', ['get', 'adcode'], '100000_JD'],
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': theme.coast[i],
        'line-width': [13, 7, 2.6][i],
        'line-opacity': (theme.engraved ? [0.13, 0.22, 0.44] : [0.29, 0.34, 0.46])[i],
        ...(theme.engraved ? { 'line-dasharray': [1.4, 0.65] } : { 'line-blur': 1.4 }),
      },
    });
  });
  layers.push({
    id: 'provinces-fill', type: 'fill', source: 'provinces',
    paint: { 'fill-color': ['case', ['==', ['get', 'adcode'], '100000_JD'], theme.border, theme.paper],
      'fill-antialias': false },
  });

  // 地形取自项目晕渲所用的 Mapzen Terrain Tiles。对 z6 的 GeoTIFF 网格离线分层设色，
  // 保留原始 WebMercator 边界，海面及外缘透明。江源对照仅实勘一侧加载地形。
  if (!enableRelief) {
    const latitudes = [52.482780222078, 36.597889133070, 16.636191878398];
    for (const i of [0, 1]) for (const j of [0, 1]) {
      const id = 'relief-' + i + j;
      const west = 90 + 22.5 * i;
      const east = west + 22.5;
      const north = latitudes[j], south = latitudes[j + 1];
      sources[id] = {
        type: 'image', url: '/data/' + id + '.webp',
        coordinates: [[west, north], [east, north], [east, south], [west, south]],
      };
      layers.push({
        id, type: 'raster', source: id,
        paint: {
          'raster-opacity': ['interpolate', ['linear'], ['zoom'], 3, variant==='yugong' ? 0.34 : variant==='xiake' ? 0.56 : theme.engraved ? 0.17 : 0.76,
            6, variant==='yugong' ? 0.5 : variant==='xiake' ? 0.64 : theme.engraved ? 0.35 : 0.9],
          'raster-saturation': theme.engraved ? -1 : 0.32,
          'raster-fade-duration': 0,
        },
      });
    }
    // 首三站地形细化到 z8。高程来自相同的网格数据，边缘渐隐接入底层。
    sources['relief-coast'] = {
      type: 'image', url: '/data/relief-coast.webp',
      coordinates: [[118.125, 31.952162238025], [123.75, 31.952162238025],
        [123.75, 27.059125784374], [118.125, 27.059125784374]],
    };
    layers.push({
      id: 'relief-coast', source: 'relief-coast', type: 'raster', minzoom: 5,
      paint: {
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 6.5, theme.engraved ? 0.24 : 0.57],
        'raster-saturation': theme.engraved ? -1 : 0.04,
        'raster-fade-duration': 0,
      },
    });
  }
  if (enableRelief) {
    layers.push({
      id: 'terrain-color-relief', type: 'color-relief', source: 'relief-dem',
      paint: {
        'color-relief-color': ['interpolate', ['linear'], ['elevation'],
          0, plain, 500, foothill, 1500, mountain, 2800, ridge, 4500, summit],
        'color-relief-opacity': theme.wash,
      },
    }, {
      id: 'terrain-hillshade', type: 'hillshade', source: 'relief-dem',
      paint: {
        'hillshade-method': 'multidirectional', 'hillshade-illumination-anchor': 'map',
        'hillshade-exaggeration': theme.relief,
        'hillshade-shadow-color': theme.shadow, 'hillshade-highlight-color': theme.highlight,
        'hillshade-accent-color': theme.accent,
      },
    });
  }

  layers.push({
    id: 'provinces-outline', type: 'line', source: 'provinces',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': theme.border, 'line-dasharray': [4, 4],
      'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.55, 6, 0.68, 10, 0.85],
      'line-opacity': theme.borderOpacity,
    },
  });

  const major: ExpressionSpecification = ['<=', ['to-number', ['get', 'scalerank'], 99], 3];
  for (const casing of [true, false]) {
    const opacity = theme.riverOpacity * (casing ? 0.68 : 1);
    const edge = casing ? 1.8 : 0;
    layers.push({
      id: casing ? 'rivers-casing' : 'rivers-core', type: 'line', source: 'rivers',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': casing ? theme.casing : theme.river,
        'line-width': ['interpolate', ['linear'], ['zoom'],
          3, ['case', major, 1.6 + edge, 0.85 + edge],
          7, ['case', major, 2.8 + edge, 1.35 + edge],
          11, ['case', major, 4 + edge, 1.9 + edge]],
        'line-opacity': ['interpolate', ['linear'], ['zoom'],
          4.5, ['case', major, opacity, 0],
          5, ['case', major, opacity, opacity * 0.3],
          6, ['case', major, opacity, opacity * 0.76],
          8, ['case', major, opacity, opacity * 0.88]],
      },
    });
  }
  return {
    version: 8, name: 'Xiake Antique Atlas (' + variant + ')', sources, layers,
    ...(enableRelief ? { sky: getSkySpec(variant) } : {}),
  };
}
