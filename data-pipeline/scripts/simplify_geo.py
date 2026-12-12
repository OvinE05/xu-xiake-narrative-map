import json
import math
import os

def perp_dist(pt, start, end):
    if start == end:
        return math.hypot(pt[0] - start[0], pt[1] - start[1])
    dx = end[0] - start[0]
    dy = end[1] - start[1]
    num = abs(dy * pt[0] - dx * pt[1] + end[0] * start[1] - end[1] * start[0])
    den = math.hypot(dx, dy)
    return num / den if den > 0 else 0.0

def rdp(points, eps):
    if len(points) <= 2:
        return points
    dmax = 0.0
    idx = 0
    for i in range(1, len(points) - 1):
        d = perp_dist(points[i], points[0], points[-1])
        if d > dmax:
            idx = i
            dmax = d
    if dmax > eps:
        left = rdp(points[: idx + 1], eps)
        right = rdp(points[idx:], eps)
        return left[:-1] + right
    return [points[0], points[-1]]

def simplify_geom(geom, eps, min_ring=4):
    gtype = geom['type']
    coords = geom['coordinates']
    if gtype == 'LineString':
        s = rdp(coords, eps)
        return {'type': gtype, 'coordinates': [[round(p[0], 3), round(p[1], 3)] for p in s]}
    elif gtype == 'MultiLineString':
        lines = []
        for line in coords:
            if len(line) < 2:
                continue
            s = rdp(line, eps)
            if len(s) >= 2:
                lines.append([[round(p[0], 3), round(p[1], 3)] for p in s])
        return {'type': gtype, 'coordinates': lines}
    elif gtype == 'Polygon':
        rings = []
        for ring in coords:
            s = rdp(ring, eps)
            if len(s) >= min_ring:
                rings.append([[round(p[0], 3), round(p[1], 3)] for p in s])
        return {'type': gtype, 'coordinates': rings}
    elif gtype == 'MultiPolygon':
        polys = []
        for poly in coords:
            rings = []
            for ring in poly:
                s = rdp(ring, eps)
                if len(s) >= min_ring:
                    rings.append([[round(p[0], 3), round(p[1], 3)] for p in s])
            if rings:
                polys.append(rings)
        return {'type': gtype, 'coordinates': polys}
    return geom

def process_file(src, dst, eps, filter_fn=None):
    with open(src, encoding='utf-8') as f:
        data = json.load(f)
    out_feats = []
    for feat in data['features']:
        if filter_fn and not filter_fn(feat):
            continue
        sg = simplify_geom(feat['geometry'], eps)
        if not sg['coordinates']:
            continue
        out_feats.append({
            'type': 'Feature',
            'properties': feat.get('properties', {}),
            'geometry': sg
        })
    out = {'type': 'FeatureCollection', 'features': out_feats}
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(f"{os.path.basename(src)}: {os.path.getsize(src)/1024:.1f} KB -> {os.path.getsize(dst)/1024:.1f} KB ({len(out_feats)} features)")

# Simplify provinces (eps=0.025 deg ~2.5km) and rivers (scalerank <= 5, eps=0.02 deg)
process_file(
    'data-pipeline/output/china_provinces.geojson',
    'frontend/public/data/china_provinces.geojson',
    eps=0.022
)
process_file(
    'data-pipeline/output/china_rivers.geojson',
    'frontend/public/data/china_rivers.geojson',
    eps=0.02,
    filter_fn=lambda feat: (feat.get('properties', {}).get('scalerank', 10) <= 5)
)
process_file(
    'data-pipeline/output/river_debate.geojson',
    'frontend/public/data/river_debate.geojson',
    eps=0.015
)
