import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { imageSources } from '../src/components/common/imageSources.ts';
import { resolveAnchorSprite, SYMBOL_CATALOG } from '../src/map/symbolMapping.ts';
import {
  actForSequence, atlasReducer, DEFAULT_FILTERS, EPILOGUE_INDEX, filterAnchors, findStops,
  INITIAL_ATLAS, JIANGYIN_ID, readAtlasHash,
} from '../src/state/atlasState.ts';

const file = (path) => new URL('../' + path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const data = JSON.parse(read('public/data/anchors.geojson'));
const history = JSON.parse(read('public/data/historical_sources.json'));
const anchors = data.features.toSorted((a, b) => a.properties.sequence - b.properties.sequence);
const range = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
const load = (hash) => atlasReducer(INITIAL_ATLAS, { type: 'load', anchors, hash: readAtlasHash(hash) });
const filter = (patch) => filterAnchors(anchors, { ...DEFAULT_FILTERS, ...patch }).map((a) => a.properties.sequence);

function checkAsset(url) {
  assert.match(url, /^\/assets\//);
  const stat = statSync(file('public' + url));
  assert.ok(stat.isFile() && stat.size > 0, url);
}

test('36 站编号连续，标识唯一，坐标、年代、分期和原典齐全', () => {
  assert.equal(data.type, 'FeatureCollection');
  assert.equal(data.metadata.totalCount, 36);
  assert.deepEqual(anchors.map((a) => a.properties.sequence), range(1, 36));
  assert.equal(new Set(anchors.map((a) => a.id)).size, 36);
  for (const { id, geometry, properties: p } of anchors) {
    assert.equal(p.id, id);
    assert.ok(id.startsWith('anh_' + p.year + '_'), id);
    assert.ok(Number.isInteger(p.year) && p.year >= 1613 && p.year <= 1640);
    assert.equal(geometry.type, 'Point');
    const [lon, lat] = geometry.coordinates;
    assert.ok(Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90, id);
    assert.ok(DEFAULT_FILTERS.visiblePhases[p.phase] && p.categories.length, id);
    for (const key of ['ancientName', 'modernName', 'essayTitle', 'originalQuote', 'ganzhiDate']) {
      assert.ok(p[key]?.trim(), id + ' ' + key);
    }
  }
});

test('五台山图库按内容去重，管线清单和发布数据一致', () => {
  const id = 'anh_1633_wutaishan';
  const gallery = anchors.find((a) => a.id === id).properties.modernComparison.gallery;
  assert.equal(gallery.length, 2);
  const hashes = gallery.map(({ url }) => createHash('sha256').update(readFileSync(file('public' + url))).digest('hex'));
  assert.equal(new Set(hashes).size, gallery.length);
  assert.deepEqual(JSON.parse(read('../data-pipeline/output/galleries_manifest.json'))[id], gallery);
  const output = JSON.parse(read('../data-pipeline/output/anchors.geojson'));
  assert.deepEqual(output.features.find((a) => a.id === id).properties.modernComparison.gallery, gallery);
});

test('36 站图录均有中文图题与原署名，编目结果和两份数据一致', () => {
  const manifest = JSON.parse(read('../data-pipeline/output/galleries_manifest.json'));
  const output = JSON.parse(read('../data-pipeline/output/anchors.geojson'));
  assert.equal(Object.keys(manifest).length, anchors.length);
  const published = Object.values(manifest).flat();
  assert.equal(published.length, 108);
  assert.equal(new Set(published.map(({ url }) => url)).size, published.length);
  for (const { id, properties: p } of anchors) {
    const gallery = p.modernComparison.gallery;
    assert.deepEqual(manifest[id], gallery);
    assert.deepEqual(output.features.find((item) => item.id === id).properties.modernComparison.gallery, gallery);
    for (const item of gallery) {
      assert.match(item.caption, /\p{Script=Han}/u, item.url);
      assert.doesNotMatch(item.caption, /核心实景写真|风光实景图/, item.url);
      assert.ok(item.license?.trim(), item.url);
    }
  }
  assert.match(manifest.anh_1613_ninghai[0].caption, /旧图.*城池坊巷/);
  assert.match(manifest.anh_1620_jiulihu[0].caption, /区域风貌.*汽车站/);
  assert.match(manifest.anh_1637_xiangjiang_rob[0].caption, /示意图/);
  assert.match(manifest.anh_1638_kunming_xishan[0].caption, /滇池/);
});

test('原图、缩图、中图、图例符号与界面本地图片均可用', () => {
  const symbols = new Set(SYMBOL_CATALOG.map((s) => s.id));
  assert.equal(symbols.size, 12);
  for (const { url } of SYMBOL_CATALOG) {
    checkAsset(url);
    assert.deepEqual(imageSources(url, 'thumb'), [url]);
  }
  for (const { properties: p } of anchors) {
    assert.ok(symbols.has(resolveAnchorSprite(p)), p.id);
    const { imageUrl, gallery } = p.modernComparison;
    assert.ok(gallery.length, p.id);
    for (const url of new Set([imageUrl, ...gallery.map((entry) => entry.url)])) {
      const [thumb, medium, original] = imageSources(url, 'thumb');
      assert.match(thumb, /^\/assets\/photos\/thumbs\/.+\.webp$/);
      assert.match(medium, /^\/assets\/photos\/medium\/.+\.webp$/);
      assert.equal(original, url);
      assert.deepEqual(imageSources(url, 'content'), [medium, thumb, original]);
      [original, thumb, medium].forEach(checkAsset);
    }
  }
  for (const dir of ['src', 'public/data']) {
    for (const name of readdirSync(file(dir), { recursive: true })) {
      if (!/\.(tsx?|css|geojson|json)$/.test(name)) continue;
      const source = read(dir + '/' + name.replaceAll('\\', '/'));
      for (const [url] of source.matchAll(/\/assets\/[\w./-]+\.(?:jpe?g|webp|png|svg|avif)/gi)) checkAsset(url);
    }
  }
});

test('前四幕逐站映射，黄果树收叁幕、曲靖启肆幕', () => {
  for (const { properties: { sequence } } of anchors) {
    assert.equal(actForSequence(sequence), sequence <= 12 ? 0 : sequence <= 17 ? 1 : sequence <= 26 ? 2 : 3);
  }
  assert.equal(anchors[25].id, 'anh_1638_huangguoshu');
  assert.equal(anchors[26].id, 'anh_1638_qujing');
  assert.equal(actForSequence(37), -1);
});

test('伍幕独立成篇，切幕和深链均不把江阴出发当归乡', () => {
  assert.equal(EPILOGUE_INDEX, 4);
  assert.equal(anchors[17].id, JIANGYIN_ID);
  const start = load('#anchor=' + JIANGYIN_ID);
  assert.equal(start.story.actIndex, 2);
  for (const state of [
    atlasReducer(start, { type: 'act', actIndex: 4, anchor: anchors[17] }),
    load('#mode=story&act=5&anchor=' + JIANGYIN_ID),
  ]) {
    assert.equal(state.story.isEpilogue, true);
    assert.equal(state.story.actIndex, 4);
    assert.equal(state.activeAnchor, null);
  }
});

test('年份上限、分期、专题、同行和事件筛选', () => {
  assert.deepEqual(filter({ maxYear: 1616 }), range(1, 6));
  assert.deepEqual(filter({ visiblePhases: { ...DEFAULT_FILTERS.visiblePhases, phase2_north_south: false } }),
    [...range(1, 12), ...range(18, 36)]);
  assert.deepEqual(filter({ activeCategory: 'karst' }), [23, 24, 26, 27, 30]);
  assert.deepEqual(filter({ companionFilter: 'jingwen' }), [...range(18, 25), 31]);
  assert.deepEqual(filter({ companionFilter: 'gupu' }), range(18, 36));
  assert.deepEqual(filter({ companionFilter: 'events' }), [8, 15, 22, 25, 31, 35, 36]);
});

test('名录兼容繁简、异名、篇名、纪事及组合关键词', () => {
  for (const [query, expected] of [
    ['《游黄山日记》', [5, 8]], ['遊黃山日記', [5, 8]], ['溯江纪源', [18, 32]],
    ['宁海西门', [1]], ['游天台山日记', [1, 2]], ['遊武夷山日記', [6]],
    ['游雁荡山日记', [3, 15]], ['湘江遇盗', [22]], ['1618  黃山', [8]],
    ['雞足山  顾仆叛去', [36]], ['五台山北台', [16]],
  ]) assert.deepEqual(filter({ searchQuery: query }), expected, query);
});

test('重访名山图例只匹配真实重访，其他名山不复用驿程图例', () => {
  assert.deepEqual(filter({ selectedSpriteFilter: '12_famous_revisit' }), [8, 15]);
  for (const index of [2, 3, 5, 7, 11, 33]) {
    assert.equal(resolveAnchorSprite(anchors[index - 1].properties), '02_karst_peaks');
  }
  assert.equal(resolveAnchorSprite(anchors[15].properties), '06_mountain_temple');
});

test('离开伍幕后主动选站重新跟随幕次，仅切换模式保留归乡', () => {
  const epilogue = load('#mode=story&act=5');
  const explore = atlasReducer(epilogue, { type: 'mode', mode: 'explore' });
  const resume = atlasReducer(explore, { type: 'mode', mode: 'story' });
  assert.equal(resume.story.isEpilogue, true);
  assert.equal(resume.activeAnchor, null);
  for (const anchor of [anchors[1], anchors[17], anchors[35]]) {
    for (const state of [
      atlasReducer(explore, { type: 'select', anchor }),
      atlasReducer(epilogue, { type: 'labJump', anchor }),
      load('#mode=explore&act=5&anchor=' + anchor.id),
    ]) {
      const story = atlasReducer(state, { type: 'mode', mode: 'story' });
      assert.equal(story.story.actIndex, actForSequence(anchor.properties.sequence));
      assert.equal(story.story.cursorSequence, anchor.properties.sequence);
      assert.equal(story.story.isEpilogue, false);
      assert.equal(story.activeAnchor, anchor);
    }
  }
});

test('图例与关键词、年代、分期、专题、同行取交集', () => {
  const selectedSpriteFilter = '03_underground_river';
  assert.deepEqual(filter({ selectedSpriteFilter }), [9, 26, 27]);
  const patch = { selectedSpriteFilter, searchQuery: '  黄果树 ', activeCategory: 'karst',
    maxYear: 1638, visiblePhases: { phase3_southwest: true }, companionFilter: 'gupu' };
  assert.deepEqual(filter(patch), [26]);
  assert.deepEqual(filter({ ...patch, maxYear: 1637 }), []);
  assert.deepEqual(filter({ ...patch, companionFilter: 'jingwen' }), []);
  assert.deepEqual(filter({ ...patch, searchQuery: '曲靖' }), [27]);
});

test('有效深链保留考据标签、视角、幕次和锚点，返回舆图保持选择', () => {
  const hash = '#mode=labs&act=4&anchor=anh_1638_qujing&perspective=human&labTab=river';
  assert.deepEqual(readAtlasHash(hash), {
    mode: 'labs', actIndex: 3, anchorId: anchors[26].id, perspective: 'human', labTab: 'river',
  });
  const state = load(hash);
  assert.equal(state.activeAnchor, anchors[26]);
  const explore = atlasReducer(state, { type: 'mode', mode: 'explore' });
  const filtered = atlasReducer(explore, { type: 'filters', filters: { activeCategory: 'karst' } });
  const labs = atlasReducer(filtered, { type: 'mode', mode: 'labs' });
  const back = atlasReducer(labs, { type: 'mode', mode: 'explore' });
  assert.equal(back.activeAnchor, anchors[26]);
  assert.deepEqual(back.filters, filtered.filters);
  assert.deepEqual(back.story, filtered.story);
});

test('非法深链回退，未知锚点不覆盖有效幕次', () => {
  for (const act of ['0', '6', '-1', '3x', '2.5', '01']) {
    const hash = '#mode=x&act=' + act + '&perspective=x&labTab=x&anchor=';
    assert.deepEqual(readAtlasHash(hash), readAtlasHash(''));
    assert.deepEqual(load(hash), load(''));
  }
  assert.equal(load('#act=4&anchor=missing').activeAnchor, anchors[26]);
});

test('七星岩原典记岩西向，过场与补录使用同段原文', () => {
  const id = 'anh_1637_guilin_qixing';
  const p = anchors.find((a) => a.id === id).properties;
  const excerpt = history.anchorExtraExcerpts[id];
  const scene = history.journeyInterludes.find((item) => item.id === 'int_guilin_torch');
  assert.match(p.originalQuote, /岩西向/);
  assert.equal(p.essayTitle, '《' + excerpt.book + '》');
  assert.ok(scene.matchToIds.includes(id));
  assert.match(excerpt.text, /火炬數枚/);
  assert.equal(scene.quote, excerpt.text);
  assert.doesNotMatch(JSON.stringify([p, history]), /洞[門门][東东]向/);
});

test('首帧脚本同步绢本、墨本和存储被禁用时的主题色', () => {
  const head = read('index.html').split('</head>')[0];
  assert.match(head, /<title>徐霞客游记 · 舆图志（1613–1640）<\/title>/);
  assert.match(head, /name="theme-color" content="#F3ECE0"/);
  const script = head.match(/<script>([\s\S]+?)<\/script>/)[1];
  for (const saved of ['ming-woodblock', 'antique-silk', null, 'unknown', 'blocked']) {
    const meta = {};
    const dataset = {};
    let storageKey;
    runInNewContext(script, {
      localStorage: { getItem(key) { storageKey = key; if (saved === 'blocked') throw Error(); return saved; } },
      document: { documentElement: { dataset }, querySelector: (q) => q === 'meta[name="theme-color"]' && meta },
    });
    assert.equal(storageKey, 'xiake_ui_theme_v3');
    assert.equal(dataset.theme, saved === 'ming-woodblock' ? saved : 'antique-silk');
    assert.equal(meta.content, saved === 'ming-woodblock' ? '#F7F3EA' : '#F3ECE0');
  }
});

test('Caddy 静态路由保留 404，缓存分层，压缩包含 GeoJSON 且跳过位图', () => {
  const config = read('../deploy/Caddyfile').replace(/#.*$/gm, '').replaceAll('\r', '').replaceAll('\t', '    ');
  assert.match(config, /@data path \/data \/data\/\*/);
  assert.match(config, /@assets path \/assets \/assets\/\*/);
  const dataBlock = config.match(/handle @data \{([\s\S]*?)\n    \}/)[1];
  const assetsBlock = config.match(/handle @assets \{([\s\S]*?)\n    \}/)[1];
  assert.doesNotMatch(dataBlock + assetsBlock, /try_files|rewrite|index\.html/);
  assert.match(dataBlock, /@geo path \*\.geojson\s+header @geo Content-Type "application\/geo\+json"/);
  assert.match(dataBlock, /header Cache-Control "no-cache"\s+file_server/);
  assert.match(assetsBlock, /@bundles path \/assets\/\*\.js \/assets\/\*\.css\s+handle @bundles \{\s+header Cache-Control "public, max-age=31536000, immutable"\s+file_server/);
  assert.match(assetsBlock, /handle \{\s+header Cache-Control "public, max-age=86400"\s+file_server/);
  assert.match(config, /handle @otherFiles \{\s+header Cache-Control "no-cache"\s+file_server/);
  assert.equal(config.match(/try_files/g)?.length, 1);
  assert.match(config, /\n    handle \{\s+header Cache-Control "no-cache"\s+try_files \{path\} \/index\.html\s+file_server/);
  const encode = config.match(/encode zstd gzip \{\s+match \{([^}]+)\}/)[1];
  assert.match(encode, /header Content-Type application\/geo\+json\*/);
  assert.doesNotMatch(encode, /image\/(?:\*|jpe?g|png|webp)/);
});

test('四十五篇原典正文与原文件一致，三十六处引文均定位在署名篇目内', () => {
  const books = JSON.parse(read('public/data/diaries.json'));
  assert.equal(books.length,45);
  const seen = new Set();
  for (const {title,lines,stops} of books) {
    const raw = read('../data-pipeline/raw/'+title+'.txt').replace(/\s/g,'');
    assert.equal(lines.join(''),raw,title);
    for (const {id,start,end} of stops) {
      const p = anchors.find(anchor=>anchor.id===id)?.properties;
      assert.ok(p && p.essayTitle.includes('《'+title+'》'),id);
      assert.equal(raw.slice(start,end),p.originalQuote.replace(/\s/g,''),id);
      assert.ok(!seen.has(id),id);
      seen.add(id);
    }
  }
  assert.equal(seen.size,36);
  assert.match(anchors[23].properties.originalQuote,/攢作碧蓮玉筍世界/);
});

test('卷首检索优先返回同名古迹，仍保留其他命中的今地', () => {
  const ids = (query)=>findStops(anchors,query).map(a=>a.properties.sequence);
  assert.deepEqual(ids('黄山').slice(0,3),[5,8,4]);
  assert.deepEqual(ids('黃山'),ids('黄山'));
  assert.deepEqual(ids('云散日朗'),[1]);
  assert.ok(ids('漓江').includes(24));
  assert.equal(ids('').length,anchors.length);
});


import {level, trail, names, paintings, transport} from '../src/components/story/waypoints.ts';

test('行旅长卷的全部行迹都能对齐路段端点，归乡另设一景',()=>{
  assert.equal(names.length,37);
  assert.equal(paintings.length,37);
  for (let i=0;i<36;i++) {
    assert.equal(trail(i,0),level(i));
    assert.equal(trail(i,1),level(i+1));
    assert.ok(paintings[i]>=0&&paintings[i]<12);
    for(let k=0;k<=50;k++)assert.ok(trail(i,k/50)>40&&trail(i,k/50)<75);
  }
});
test('行旅方式区分水路、山路与转卷，逆向翻阅沿用同一段的方式',()=>{
  const place=(sequence,year)=>({properties:{sequence,year}});
  assert.equal(transport(place(1,1613),place(2,1613)),'徒步');
  assert.equal(transport(place(23,1637),place(24,1637)),'行舟');
  assert.equal(transport(place(24,1637),place(23,1637)),'行舟');
  assert.equal(transport(place(3,1613),place(4,1616)),'转卷');
  assert.equal(transport(place(23,1637),place(26,1638)),'转卷');
});

import {edgeSpeed, edgeStep} from '../src/components/story/edgeScroll.ts';

test('拖行者靠边加速，左右对称，回到画中停滚',()=>{
  for (const width of [390,970,1440]) {
    assert.equal(edgeSpeed(width/2,width),0);
    assert.ok(edgeSpeed(width-5,width)>edgeSpeed(width-40,width));
    assert.ok(edgeSpeed(width-40,width)>0);
    assert.equal(edgeSpeed(15,width),-edgeSpeed(width-15,width));
    assert.equal(edgeSpeed(-20,width),edgeSpeed(0,width));
  }
});

test('按住不动可连续过站，到头即停，低帧率不跳站',()=>{
  for (const hz of [30,60,120]) {
    let place=22;
    for (let frame=0;frame<3*hz;frame++)place+=edgeStep(place,36,edgeSpeed(389,390),1000/hz);
    assert.ok(Math.abs(place-25.6)<1e-8);
  }
  assert.equal(edgeStep(36,36,1,16),0);
  assert.equal(edgeStep(0,36,-1,16),0);
  assert.equal(edgeStep(35.99,36,1,16)+35.99,36);
  assert.equal(edgeStep(12,36,1,-80),0);
  assert.ok(edgeStep(12,36,1,900)<0.1);
});
