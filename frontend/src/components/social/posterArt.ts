import type { AnchorFeature, UiTheme } from '../../types/xiake';

type Pen = CanvasRenderingContext2D;
type Palette = { paper: string; ink: string; faint: string; pigment: string };
export type Provinces = GeoJSON.FeatureCollection<GeoJSON.MultiPolygon | GeoJSON.Polygon>;

export const WIDTH = 1080;
export const HEIGHT = 1620;
export const SERIF = '"Songti SC", "STSong", "SimSun", "Noto Serif SC", serif';
const SEAL = '#a03426';

function drawPaper(ctx: Pen, colors: Palette, landscape: HTMLImageElement) {
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 全景原画自带崖上行者，按原比例铺开，山雾融入上下纸色。
  ctx.save();
  const top = 612;
  const h = WIDTH * landscape.naturalHeight / landscape.naturalWidth;
  ctx.globalCompositeOperation = 'multiply';
  ctx.filter = colors.pigment === colors.ink ? 'grayscale(1)' : 'saturate(0.76)';
  ctx.globalAlpha = 0.89;
  ctx.drawImage(landscape, 0, top, WIDTH, h);
  ctx.restore();
  const fade = ctx.createLinearGradient(0, top, 0, top + h);
  fade.addColorStop(0, colors.paper);
  fade.addColorStop(0.18, colors.paper + 'ed');
  fade.addColorStop(0.38, colors.paper + '00');
  fade.addColorStop(0.78, colors.paper + '00');
  fade.addColorStop(1, colors.paper);
  ctx.fillStyle = fade;
  ctx.fillRect(0, top - 1, WIDTH, h + 2);

  // 固定纸纹，落款编辑时保持同一张纸。
  let seed = 1613;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  ctx.fillStyle = colors.faint + '12';
  for (let n = 0; n < 18500; n++) {
    ctx.fillRect(random() * WIDTH, random() * HEIGHT, 0.5 + random() * 3, 0.8);
  }
}

function drawTitleSlip(ctx: Pen, colors: Palette) {
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(850, 100, 132, 450);
  ctx.lineWidth = 1;
  ctx.strokeRect(857, 107, 118, 436);
  ctx.fillStyle = colors.ink;
  ctx.font = '700 68px ' + SERIF;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from('霞客行迹签').forEach((ch, i) => ctx.fillText(ch, 916, 171 + 78 * i));
}

const closing = '，。；、！？：」》”';
const opening = '「《“';
type Glyph = { ch: string; advance: number };

function measureColumn(ctx: Pen, text: string, size: number): Glyph[] {
  ctx.font = '500 ' + size + 'px ' + SERIF;
  return Array.from(text, (ch) => ({
    ch,
    advance: '，。；、：'.includes(ch) ? size * 0.58 : Math.max(size * 0.9, ctx.measureText(ch).width) + size * 0.11,
  }));
}

// 在可用高度内求各列断点，先保留整句，其次按分句断开。禁则不允许列首句读、列末开引号。
export function layoutQuote(ctx: Pen, text: string) {
  const count = Math.max(3, Math.min(5, Math.ceil(Array.from(text).length / 21)));
  const height = 628;
  for (let size = 38; size >= 1; size--) {
    const glyphs = measureColumn(ctx, text, size);
    const target = glyphs.reduce((sum, g) => sum + g.advance, 0) / count;
    if (target > height) continue;
    const costs = Array.from({ length: count + 1 }, () => Array(glyphs.length + 1).fill(Infinity) as number[]);
    const cuts = costs.map((row) => row.map(() => 0));
    costs[0][0] = 0;
    for (let col = 1; col <= count; col++) {
      for (let end = col; end <= glyphs.length; end++) {
        const last = glyphs[end - 1].ch;
        if (opening.includes(last) || (end < glyphs.length && closing.includes(glyphs[end].ch))) continue;
        const penalty = /[。！？」”]/u.test(last) ? 0 : closing.includes(last) ? 2 : 6;
        let used = 0;
        for (let start = end - 1; start >= col - 1; start--) {
          used += glyphs[start].advance;
          if (used > height) break;
          const cost = costs[col - 1][start] + ((target - used) / size) ** 2 + penalty;
          if (cost < costs[col][end]) {
            costs[col][end] = cost;
            cuts[col][end] = start;
          }
        }
      }
    }
    let end = glyphs.length;
    if (!Number.isFinite(costs[count][end])) continue;
    const columns: Glyph[][] = [];
    for (let col = count; col > 0; col--) {
      const start = cuts[col][end];
      columns.unshift(glyphs.slice(start, end));
      end = start;
    }
    return { size, columns };
  }
  throw new Error('原典无法分栏');
}

function verticalLine(ctx: Pen, glyphs: Glyph[], size: number, x: number, y: number) {
  for (const { ch, advance } of glyphs) {
    ctx.save();
    ctx.translate(x, y + advance / 2);
    if ('「」《》“”：；'.includes(ch)) ctx.rotate(Math.PI / 2);
    if ('，。、'.includes(ch)) ctx.translate(size * 0.44, -size * 0.34);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    y += advance;
  }
}

function drawVerticalQuote(ctx: Pen, colors: Palette, anchor: AnchorFeature) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.ink;
  const { size, columns } = layoutQuote(ctx, anchor.properties.originalQuote);
  const spacing = 448 / (columns.length - 1);
  columns.forEach((line, i) => verticalLine(ctx, line, size, 743 - i * spacing, 118));
  ctx.fillStyle = colors.faint;
  const source = '徐霞客' + anchor.properties.essayTitle;
  verticalLine(ctx, measureColumn(ctx, source, 26), 26, 154, 162);
  ctx.fillStyle = SEAL;
  ctx.fillRect(150, 122, 8, 8);
}

function drawJourneyMap(ctx: Pen, colors: Palette, anchors: AnchorFeature[], stamps: Set<string>,
  selected: AnchorFeature, provinces?: Provinces) {
  const coords = anchors.map((a) => a.geometry.coordinates);
  const xs = coords.map(([x]) => x);
  const ys = coords.map(([, y]) => y);
  const west = Math.min(...xs), east = Math.max(...xs);
  const south = Math.min(...ys), north = Math.max(...ys);
  const lat = (south + north) / 2;
  const cos = Math.cos(lat * Math.PI / 180);
  const scale = Math.min(344 / Math.max(1, (east - west) * cos), 274 / Math.max(1, north - south));
  const project = ([lon, latitude]: number[]) =>
    [279 + (lon - (east + west) / 2) * cos * scale, 1366 + (lat - latitude) * scale];

  ctx.save();
  ctx.beginPath();
  ctx.rect(75, 1200, 408, 334);
  ctx.clip();
  ctx.strokeStyle = colors.pigment + '30';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (const { geometry } of provinces?.features ?? []) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const polygon of polygons) {
      for (const ring of polygon) {
        ring.forEach((point, i) => {
          const [x, y] = project(point);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
      }
    }
  }
  ctx.stroke();
  ctx.restore();

  // 足迹为独立点位，淡墨底图只描省界。先落墨再盖印，重游重合时不遮朱砂。
  const dot = (anchor: AnchorFeature, radius: number) => {
    const [x, y] = project(anchor.geometry.coordinates);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
  };
  ctx.fillStyle = colors.pigment + '9a';
  for (const a of anchors) {
    if (a === selected) continue;
    dot(a, 4);
    ctx.fill();
  }
  ctx.fillStyle = SEAL;
  for (const a of anchors) {
    if (stamps.has(a.properties.id)) {
      dot(a, 5.5);
      ctx.fill();
    }
  }
  dot(selected, 11);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colors.ink;
  ctx.stroke();
}

export function coordinates(anchor: AnchorFeature) {
  const precision = anchor.properties.precision;
  if (precision === 'approximate_area') return '约略区段';
  const digits = precision === 'exact_poi' ? 3 : 2;
  const [lon, lat] = anchor.geometry.coordinates;
  return lon.toFixed(digits) + '°E  ' + lat.toFixed(digits) + '°N' + (digits === 2 ? ' · 县域参考' : '');
}

function drawColophon(ctx: Pen, colors: Palette, anchor: AnchorFeature, count: number, total: number, name: string) {
  const p = anchor.properties;
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.ink;
  ctx.font = '700 34px ' + SERIF;
  ctx.fillText(p.year + '  ·  ' + p.ancientName.split('（')[0], 535, 1260, 450);
  ctx.fillStyle = colors.faint;
  ctx.font = '500 23px ' + SERIF;
  ctx.fillText(p.modernName.split('（')[0], 535, 1311, 445);
  ctx.fillText(coordinates(anchor), 535, 1353, 448);
  ctx.fillText('落印  ' + count + ' / ' + total + (count ? ' 处' : '  ·  初展舆图'), 535, 1403);
  ctx.font = '600 27px ' + SERIF;
  ctx.fillStyle = colors.ink;
  ctx.fillText((name.trim() || '当代行旅者') + '  藏', 535, 1490, 238);

  ctx.textAlign = 'center';
  ctx.font = '700 32px ' + SERIF;
  ctx.strokeStyle = SEAL;
  ctx.lineWidth = 3;
  ['山河在望', '行迹留存'].forEach((inscription, i) => {
    const x = 803 + i * 98;
    ctx.fillStyle = SEAL;
    if (i) ctx.fillRect(x, 1446, 83, 83);
    else ctx.strokeRect(x, 1446, 83, 83);
    ctx.fillStyle = i ? colors.paper : SEAL;
    Array.from(inscription).forEach((ch, j) => ctx.fillText(ch, x + (j < 2 ? 60 : 23), 1471 + j % 2 * 35));
  });
}

export function drawPoster(ctx: Pen, theme: UiTheme, anchor: AnchorFeature, anchors: AnchorFeature[],
  stampedIds: string[], name: string, landscape: HTMLImageElement, provinces?: Provinces) {
  const colors = theme === 'ming-woodblock'
    ? { paper: '#fcf9f1', ink: '#272420', faint: '#59524b', pigment: '#272420' }
    : { paper: '#f6efde', ink: '#30261e', faint: '#665644', pigment: '#375d54' };
  const stamps = new Set(stampedIds);
  ctx.save();
  drawPaper(ctx, colors, landscape);
  drawTitleSlip(ctx, colors);
  drawVerticalQuote(ctx, colors, anchor);
  drawJourneyMap(ctx, colors, anchors, stamps, anchor, provinces);
  drawColophon(ctx, colors, anchor, stamps.size, anchors.length, name);
  ctx.restore();
}
