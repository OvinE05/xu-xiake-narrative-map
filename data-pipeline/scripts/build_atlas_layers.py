"""Build the offline atlas layers from WGS84 features and numeric elevation samples.

Python 3.10+, numpy, scipy, shapely>=2 and Pillow with TIFF and WebP support.
Run from any directory with python data-pipeline/scripts/build_atlas_layers.py
Pass --cache PATH to reuse downloaded GeoTIFFs. First run needs network access.
The raster boundaries in parchmentStyle.ts match the XYZ grid below.

Provenance and terms (data accessed 2026-12-13)
- Natural Earth 1:10m populated places, rivers and land. Public domain.
  https://www.naturalearthdata.com/about/terms-of-use/
- Mapzen Terrain Tiles via AWS Open Data. GEOTIFF height samples over China and
  adjacent areas, rendered as tinted shaded relief. GMTED2010 / SRTM data
  courtesy of the U.S. Geological Survey. Global ETOPO1 data from NOAA.
  https://registry.opendata.aws/terrain-tiles/
  https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- Province outlines are the repository's existing DataV GeoAtlas extract from
  https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json
  Source notes and usage terms: https://datav.aliyun.com/portal/school/atlas/area_selector
  Existing source terms apply. No new redistribution rights are asserted.
"""
import argparse
import concurrent.futures
import json
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'frontend/public/data'
RAW = ROOT / 'data-pipeline/raw/geo'
PLACES = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson'


def cached(cache, name, url):
    file = cache / name
    if not file.exists():
        with urllib.request.urlopen(url, timeout=40) as response:
            payload = response.read()
        file.write_bytes(payload)
    return file


def write_towns(cache):
    file = cached(cache, 'places.geojson', PLACES)
    towns = {}
    for feature in json.loads(file.read_text(encoding='utf-8'))['features']:
        x, y = feature['geometry']['coordinates']
        p = feature['properties']
        name, rank = p['NAME_ZH'], p['SCALERANK']
        if not (name and 94 < x < 126 and 20 < y < 42 and p['ADM0_A3'] in ('CHN', 'TWN', 'MAC', 'HKG')):
            continue
        if (rank <= 7 or name in ('临海', '十堰', '丹江口', '扬州')) and not name.endswith(('县', '镇', '区', '街道')):
            towns[name] = [name, round(x, 3), round(y, 3), rank]
    lines = ['// Natural Earth 1:10m Populated Places, NAME_ZH, WGS84, SCALERANK.',
             'export const towns: [string, number, number, number][] = [']
    lines.extend('  ' + json.dumps(row, ensure_ascii=False) + ',' for row in towns.values())
    (ROOT / 'frontend/src/map/towns.ts').write_text('\n'.join(lines + ['];', '']), encoding='utf-8')


def read_raw(name):
    return json.loads((RAW / name).read_text(encoding='utf-8'))['features']


def write_geo(name, features):
    content = dict(type='FeatureCollection', features=features)
    (DATA / (name + '.geojson')).write_text(json.dumps(content, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def round_geo(value):
    if isinstance(value, (list, tuple)):
        return [round_geo(v) for v in value]
    if isinstance(value, dict):
        return {key: round_geo(v) for key, v in value.items()}
    if isinstance(value, float):
        return round(value, 5)
    return value


def feature(geometry, **fields):
    return round_geo(dict(type='Feature', properties=fields, geometry=mapping(geometry)))


def write_vectors():
    # Keep the original coast detail, including small islands and JD strokes.
    write_geo('atlas-provinces', round_geo(read_raw('china_provinces.json')))
    region = box(71, 8, 144, 59)
    # Keep distant shores for portrait overviews and the lowest zoom. Limit at the Mercator poles.
    countries = [shape(i['geometry']) for i in read_raw('ne_land.geojson')]
    land = unary_union(countries).intersection(box(-180, -85, 180, 85)).simplify(.02)
    write_geo('atlas-land', [feature(land)])
    rivers = []
    for f in read_raw('ne_10m_rivers_lake.geojson'):
        g = shape(f['geometry'])
        if not region.intersects(g):
            continue
        rivers.append(feature(g.intersection(region).simplify(.0035),
                              name=f['properties']['name'], scalerank=f['properties']['scalerank']))
    write_geo('atlas-rivers', rivers)


def terrain(cache, z, xs, ys):
    def tile(xy):
        x, y = xy
        url = f'https://s3.amazonaws.com/elevation-tiles-prod/geotiff/{z}/{x}/{y}.tif'
        file = cached(cache, f'{x}-{y}.tif', url)
        with Image.open(file) as grid:
            return np.asarray(grid, dtype='float32')

    keys = [(x, y) for y in ys for x in xs]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        tiles = dict(zip(keys, pool.map(tile, keys)))
    dem = np.block([[tiles[x, y] for x in xs] for y in ys])
    surface = gaussian_filter(dem, .52 if z == 8 else .85)
    dy, dx = np.gradient(surface)
    gy, gx = np.gradient(gaussian_filter(dem, 3))
    # Two scales of northwestern lighting.
    contrast = 1.6 if z == 8 else 1
    light = .28 * np.tanh((dx + dy) * .010 * contrast) + .18 * np.tanh((gx + gy) * .020 * contrast)
    palette = [(0, [247, 237, 209]), (70, [229, 228, 198]), (400, [187, 205, 172]),
               (950, [136, 179, 158]), (1900, [108, 150, 141]), (3000, [116, 151, 146]),
               (4900, [156, 167, 155]), (6500, [242, 234, 210])]
    colors = np.empty((*dem.shape, 4), dtype='uint8')
    for k in range(3):
        component = np.interp(surface, [d[0] for d in palette], [d[1][k] for d in palette])
        colors[:, :, k] = np.clip(component + light * 155, 0, 255)
    alpha = np.clip((surface + 1) / 14, 0, 1)
    for axis in [0, 1]:
        n = dem.shape[axis]
        edge = np.minimum(np.arange(n), np.arange(n)[::-1])
        fade = np.clip(edge / (340 if z == 8 else 680), 0, 1)
        alpha *= (fade * fade * (3 - 2 * fade)).reshape((1, -1) if axis else (-1, 1))
    colors[:, :, 3] = 255 * alpha
    for j in range(len(ys) // 4):
        for i in range(len(xs) // 4):
            patch = colors[j*2048:(j+1)*2048, i*2048:(i+1)*2048]
            filename = f'relief-{i}{j}.webp' if z == 6 else 'relief-coast.webp'
            Image.fromarray(patch).save(DATA / filename, quality=82, method=4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    options = parser.parse_args()
    DATA.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temporary:
        cache = options.cache or Path(temporary)
        cache.mkdir(parents=True, exist_ok=True)
        write_vectors()
        write_towns(cache)
        terrain(cache, 6, range(48, 56), range(21, 29))
        terrain(cache, 8, range(212, 216), range(104, 108))


if __name__ == '__main__':
    main()
