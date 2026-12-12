import type { SkySpecification, StyleSpecification } from 'maplibre-gl';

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

/**
 * 仅在按需开启「山川晕渲 (3D)」时注入合法的 MapLibre GL v5 Sky 天空参数
 */
export function getSkySpec(_variant: MapStyleVariant): SkySpecification {
  return {
    'sky-color': '#9FBAC6',
    'horizon-color': '#EFE5D1',
    'fog-color': '#E6DAC2',
    'sky-horizon-blend': 0.5,
    'horizon-fog-blend': 0.5,
    'fog-ground-blend': 0.4,
    'atmosphere-blend': 0.48,
  };
}

/**
 * 「馆藏绢本 × 明刻墨本」60fps 古籍历史地理底图引擎
 * - antique-silk：默认馆藏绢本青绿舆图（陈年古绢地、石绿花青河脉、三层古海波纹）
 * - ming-woodblock：明代《广舆图》墨线刻本风（素宣底色、浓墨省界、朱砂行迹高反差）
 * - yugong：《禹贡》旧说底图（古棕拓本）
 * - xiake：《溯江纪源》实勘底图（青绿绢本水系）
 */
export function createParchmentMapStyle(
  enableRelief = false,
  variant: MapStyleVariant = 'antique-silk'
): StyleSpecification {
  const isWoodblock = variant === 'ming-woodblock';
  const isYugong = variant === 'yugong';
  const isXiake = variant === 'xiake';

  const seaColor = isWoodblock
    ? '#EBE4D4'
    : isYugong
    ? '#DFD6C4'
    : isXiake
    ? '#CBD9DF'
    : '#CFDADE';

  const graticuleColor = isWoodblock ? '#9B8C75' : isYugong ? '#B3A48A' : '#AC9C82';

  const coastOuter = isWoodblock ? '#C2B49A' : isYugong ? '#C9BCA4' : '#B5C7CE';
  const coastMid = isWoodblock ? '#A5947B' : isYugong ? '#B8A88D' : '#9CB4BE';
  const coastInner = isWoodblock ? '#7D6D58' : isYugong ? '#9F8F76' : '#7B9AA7';

  const riverCasing = isWoodblock ? '#DDD3BF' : isYugong ? '#CEC4B1' : '#C2D4DB';
  const riverCore = isWoodblock ? '#3E5261' : isYugong ? '#7D766B' : '#284966';
  const borderCol = isWoodblock ? '#5B4D3E' : isYugong ? '#A49276' : '#9C886C';

  const sources: StyleSpecification['sources'] = {
    graticule: {
      type: 'geojson',
      data: buildGraticuleGeoJSON(),
    },
    provinces: {
      type: 'geojson',
      data: '/data/china_provinces.geojson',
    },
    rivers: {
      type: 'geojson',
      data: '/data/china_rivers.geojson',
    },
  };

  if (enableRelief) {
    sources['relief-dem'] = {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 10,
      encoding: 'terrarium',
    };
    sources['terrain-dem'] = {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 10,
      encoding: 'terrarium',
    };
  }

  const layers: StyleSpecification['layers'] = [
    {
      id: 'background-sea',
      type: 'background',
      paint: {
        'background-color': seaColor,
      },
    },
    {
      id: 'graticule-lines',
      type: 'line',
      source: 'graticule',
      paint: {
        'line-color': graticuleColor,
        'line-width': ['case', ['==', ['get', 'major'], 1], 0.85, 0.45],
        'line-dasharray': [3, 4],
        'line-opacity': ['case', ['==', ['get', 'major'], 1], 0.42, 0.22],
      },
    },
    {
      id: 'provinces-coast-ripple-outer',
      type: 'line',
      source: 'provinces',
      paint: {
        'line-color': coastOuter,
        'line-width': 12,
        'line-opacity': 0.34,
      },
    },
    {
      id: 'provinces-coast-ripple-mid',
      type: 'line',
      source: 'provinces',
      paint: {
        'line-color': coastMid,
        'line-width': 6.5,
        'line-opacity': 0.38,
      },
    },
    {
      id: 'provinces-coast-ripple-inner',
      type: 'line',
      source: 'provinces',
      paint: {
        'line-color': coastInner,
        'line-width': 2.6,
        'line-opacity': 0.52,
      },
    },
    {
      id: 'provinces-fill',
      type: 'fill',
      source: 'provinces',
      paint: {
        'fill-color': isWoodblock
          ? [
              'match',
              ['get', 'name'],
              '云南省', '#EFE7D6',
              '贵州省', '#F1E9D9',
              '广西壮族自治区', '#F2EBDC',
              '江苏省', '#F8F4EA',
              '浙江省', '#F7F2E7',
              '#F5EFE2',
            ]
          : isYugong
          ? [
              'match',
              ['get', 'name'],
              '四川省', '#E6DAC1',
              '青海省', '#E2D6BC',
              '西藏自治区', '#DFD2B7',
              '#ECE3CE',
            ]
          : isXiake
          ? [
              'match',
              ['get', 'name'],
              '青海省', '#E1E9DD',
              '西藏自治区', '#DFE7DB',
              '云南省', '#E6ECD6',
              '四川省', '#E8E7D3',
              '湖北省', '#EDEBE0',
              '湖南省', '#ECEADF',
              '江苏省', '#F3EFE4',
              '#EFE9DA',
            ]
          : [
              'match',
              ['get', 'name'],
              '云南省', '#E4DAC2',
              '贵州省', '#E7DEC8',
              '广西壮族自治区', '#E8E0CC',
              '四川省', '#E6DDC8',
              '西藏自治区', '#DFD5BB',
              '青海省', '#E1D7BE',
              '江苏省', '#F2ECDD',
              '浙江省', '#F0E9D8',
              '安徽省', '#EFE8D7',
              '福建省', '#EDE5D3',
              '江西省', '#EDE5D3',
              '湖南省', '#ECE3D0',
              '#ECE3D1',
            ],
        'fill-opacity': 0.99,
      },
    },
    {
      id: 'provinces-highlight-corridor',
      type: 'fill',
      source: 'provinces',
      filter: [
        'in',
        ['get', 'name'],
        [
          'literal',
          [
            '云南省',
            '贵州省',
            '广西壮族自治区',
            '湖南省',
            '江西省',
            '浙江省',
            '福建省',
            '安徽省',
            '江苏省',
          ],
        ],
      ],
      paint: {
        'fill-color': isWoodblock ? '#A67725' : isYugong ? '#8A5429' : '#28594B',
        'fill-opacity': isWoodblock ? 0.04 : isYugong ? 0.035 : 0.055,
      },
    },
  ];

  if (enableRelief) {
    layers.push(
      {
        id: 'terrain-color-relief',
        type: 'color-relief',
        source: 'relief-dem',
        paint: {
          'color-relief-color': [
            'interpolate',
            ['linear'],
            ['elevation'],
            0, '#EFE6D2',
            500, '#E2E3CE',
            1500, '#CED6BE',
            2800, '#C4B699',
            4500, '#EAE5D8',
          ],
          'color-relief-opacity': 0.25,
        },
      },
      {
        id: 'terrain-hillshade',
        type: 'hillshade',
        source: 'relief-dem',
        paint: {
          'hillshade-method': 'multidirectional',
          'hillshade-illumination-anchor': 'map',
          'hillshade-exaggeration': 0.36,
          'hillshade-shadow-color': 'rgba(72, 60, 44, 0.45)',
          'hillshade-highlight-color': 'rgba(252, 247, 236, 0.52)',
          'hillshade-accent-color': 'rgba(138, 114, 82, 0.25)',
        },
      }
    );
  }

  layers.push(
    {
      id: 'provinces-outline',
      type: 'line',
      source: 'provinces',
      paint: {
        'line-color': borderCol,
        'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.85, 6, 1.3, 10, 1.7],
        'line-opacity': isWoodblock ? 0.88 : 0.78,
      },
    },
    {
      id: 'rivers-casing',
      type: 'line',
      source: 'rivers',
      paint: {
        'line-color': riverCasing,
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          3, ['case', ['<=', ['get', 'scalerank'], 3], 3.8, 1.6],
          7, ['case', ['<=', ['get', 'scalerank'], 3], 5.8, 2.5],
        ],
        'line-opacity': isYugong ? 0.35 : 0.65,
      },
    },
    {
      id: 'rivers-core',
      type: 'line',
      source: 'rivers',
      paint: {
        'line-color': riverCore,
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          3, ['case', ['<=', ['get', 'scalerank'], 2], 1.7, 0.85],
          7, ['case', ['<=', ['get', 'scalerank'], 2], 2.9, 1.35],
          11, ['case', ['<=', ['get', 'scalerank'], 2], 4.0, 1.85],
        ],
        'line-opacity': isYugong
          ? 0.42
          : ['case', ['<=', ['get', 'scalerank'], 3], 0.86, 0.52],
      },
    }
  );

  const spec: StyleSpecification = {
    version: 8,
    name: `Xiake Antique Atlas (${variant})`,
    sources,
    layers,
  };
  if (enableRelief) {
    spec.sky = getSkySpec(variant);
  }
  return spec;
}
