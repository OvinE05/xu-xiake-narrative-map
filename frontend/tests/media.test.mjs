import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { imageSources } from '../src/components/common/imageSources.ts';
import { createParchmentMapStyle } from '../src/map/parchmentStyle.ts';

const file = (path) => new URL('../' + path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const json = (path) => JSON.parse(read(path));
const list = (dir) => readdirSync(file(dir), { recursive: true })
  .map((name) => dir + '/' + name.replaceAll('\\', '/'));
// Compare exact spelling even on case-insensitive development filesystems.
const published = new Set(list('public').map((name) => name.slice('public'.length)));

function checkFile(url, from) {
  assert.ok(published.has(url), `${from} → ${url} 不存在或大小写不匹配`);
  const data = readFileSync(file('public' + url));
  assert.ok(data.length, url);
  if (/\.webp$/i.test(url)) {
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', url);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', url);
    assert.equal(data.readUInt32LE(4) + 8, data.length, url);
  } else if (/\.jpe?g$/i.test(url)) {
    assert.equal(data.readUInt16BE(0), 0xffd8, url);
    assert.equal(data.readUInt16BE(data.length - 2), 0xffd9, url);
  } else if (/\.png$/i.test(url)) {
    assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a', url);
  } else if (/\.woff2$/i.test(url)) {
    assert.equal(data.toString('ascii', 0, 4), 'wOF2', url);
    assert.equal(data.readUInt32BE(8), data.length, url);
    assert.match(read('public' + url.replace(/\.woff2$/i, '-OFL.txt')), /SIL Open Font License/i);
  } else if (/\.svg$/i.test(url)) {
    assert.match(data.toString('utf8'), /<svg\b/i, url);
  }
  return data;
}

test('入口、分享图、字体、动效和界面引用的静态文件均可读取', () => {
  const files = ['index.html', ...list('src'), ...list('public/assets/motion'), ...list('public/data')];
  const checked = new Set();
  for (const path of files) {
    if (!/\.(?:html|tsx?|js|css|geojson|json)$/.test(path)) continue;
    const refs = /["'`(](\/(?!\/|src\/)[\w./-]+\.[a-z0-9]+)(?=["'`)#?])/gi;
    for (const [, url] of read(path).matchAll(refs)) {
      if (checked.has(url)) continue;
      checkFile(url, path);
      checked.add(url);
    }
  }
});

test('地图运行时生成的本地地形分片均存在，地理数据可解析且非空', () => {
  for (const theme of ['antique-silk', 'ming-woodblock', 'yugong', 'xiake']) {
    for (const relief of [false, true]) {
      const { sources } = createParchmentMapStyle(relief, theme);
      for (const [id, source] of Object.entries(sources)) {
        const url = source.url ?? source.data;
        if (typeof url === 'string' && url.startsWith('/')) checkFile(url, theme + '/' + id);
      }
    }
  }
  for (const url of published) {
    if (!url.startsWith('/data/') || !url.endsWith('json')) continue;
    const value = json('public' + url);
    if (url.endsWith('.geojson')) {
      assert.equal(value.type, 'FeatureCollection', url);
      assert.ok(Array.isArray(value.features) && value.features.length, url);
    } else {
      assert.ok(Object.keys(value).length, url);
    }
  }
});

test('逐站核对发布图册、清单、旧版封面及全部尺寸，拦截重复图和损坏文件', () => {
  const output = '../data-pipeline/output/';
  const gallery = json(output + 'galleries_manifest.json');
  const covers = json(output + 'photos_manifest.json');
  const byStation = (path) => Object.fromEntries(json(path).features.map(
    ({ id, properties }) => [id, properties.modernComparison],
  ));
  const stations = byStation('public/data/anchors.geojson');
  assert.deepEqual(stations, byStation(output + 'anchors.geojson'));
  assert.ok(Object.keys(stations).length, '站点资料为空');
  assert.deepEqual(Object.keys(stations).sort(), Object.keys(gallery).sort());
  for (const [id, photos] of Object.entries(stations)) {
    assert.deepEqual(photos.gallery, gallery[id], id);
    assert.ok(photos.gallery.length, id);
    // A legacy fallback can be a second encoding of a retained photo.
    // Validate its files without counting it as a visible gallery entry.
    if (photos.imageUrl) {
      assert.equal(covers[id]?.localUrl, photos.imageUrl, id);
      for (const path of imageSources(photos.imageUrl, 'thumb')) checkFile(path, id);
    }
    const hashes = new Map();
    for (const { url, caption, license } of photos.gallery) {
      assert.ok(caption?.trim() && license?.trim(), url);
      assert.ok(url.startsWith('/assets/photos/' + id), id + ' → ' + url);
      const variants = imageSources(url, 'thumb');
      assert.equal(variants.length, 3, url);
      for (const [size, path] of variants.entries()) {
        const data = checkFile(path, id);
        const hash = createHash('sha256').update(data).digest('hex');
        const key = size + '/' + hash;
        assert.ok(!hashes.has(key), `${path} 与 ${hashes.get(key)} 内容重复`);
        hashes.set(key, path);
      }
    }
  }
});

test('行旅影像逐站对应，均有独立的古今对读与视频编号', () => {
  const notes = json('src/state/fieldNotes.json');
  const ids = json('public/data/anchors.geojson').features.map(a => a.id);
  assert.deepEqual(Object.keys(notes).sort(), ids.sort());
  const videos = new Set();
  for (const id of ids) {
    const { bvid, past, present, label, theme, scope } = notes[id];
    assert.match(bvid, /^BV[0-9A-Za-z]{10}$/);
    assert.ok(past && present && past !== present && label && theme, id);
    assert.ok(['景点', '区域'].includes(scope), id);
    assert.ok(!videos.has(bvid), id);
    videos.add(bvid);
  }
});
