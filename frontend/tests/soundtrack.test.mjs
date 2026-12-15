import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { musicFor, parseMusicChoice, SCORES, TRACKS } from '../src/state/music.ts';
import {
  DEFAULT_INTERVAL_MS, MANUAL_TRAVEL_MS, travelDuration, travelProgress,
} from '../src/state/journey.ts';

const asset = (path) => readFileSync(new URL('../public' + path, import.meta.url));
const stations = new Map(JSON.parse(asset('/data/anchors.geojson')).features.map((a) => [a.id, a]));

test('自动选曲区分山水、寺院、洞穴、地热和特殊行旅事件', () => {
  assert.equal(musicFor(null), 'cloister');
  for (const [id, track] of Object.entries({
    anh_1613_tiantai: 'ridge',
    anh_1616_wuyi: 'river',
    anh_1623_songshan: 'cloister',
    anh_1637_guilin_qixing: 'grotto',
    anh_1637_yangshuo_li: 'river',
    anh_1638_anning_spring: 'grotto',
    anh_1639_tengchong_rehai: 'grotto',
    anh_1637_xiangjiang_rob: 'grotto',
    anh_1639_baoshan_starve: 'cloister',
  })) {
    assert.ok(stations.has(id), id);
    assert.equal(musicFor(stations.get(id)), track, id);
  }
});

test('插叙优先于格物专题，专题优先于当前站', () => {
  const mountain = stations.get('anh_1613_tiantai');
  const river = stations.get('anh_1616_wuyi');
  for (const [scene, track] of Object.entries({
    rain: 'ridge', snow: 'ridge', tiger: 'ridge', boat: 'river',
    bandit: 'grotto', cave: 'grotto', volcano: 'grotto', hardship: 'cloister',
  })) {
    assert.equal(musicFor(mountain, scene, track === 'river' ? 'analytics' : 'river'), track, scene);
  }
  for (const [lab, track] of Object.entries({
    river: 'river', karst: 'grotto', elevation: 'ridge', analytics: 'cloister',
  })) {
    assert.equal(musicFor(track === 'river' ? mountain : river, undefined, lab), track, lab);
  }
});

test('选曲偏好仅接受有效曲目标识，空值、旧设置和无效键回到自动', () => {
  const names = { ridge: '晴岚', river: '兰舟', grotto: '石泉', cloister: '松庭' };
  assert.deepEqual(TRACKS.toSorted(), Object.keys(names).sort());
  for (const track of TRACKS) {
    assert.equal(SCORES[track].name, names[track]);
    assert.equal(parseMusicChoice(track), track);
  }
  for (const value of [null, '', 'auto', 'mountain_wind', 'RIVER', ' ridge', 'constructor', '__proto__']) {
    assert.equal(parseMusicChoice(value), 'auto', String(value));
  }
});

test('三档倍速均保留驻足时间，慢速行进不超过上限', () => {
  assert.equal(DEFAULT_INTERVAL_MS, 6500);
  assert.equal(MANUAL_TRAVEL_MS, 4200);
  for (const [speed, duration] of [[0.5, 3800], [1, 2800], [2, 1400]]) {
    const interval = DEFAULT_INTERVAL_MS / speed;
    assert.equal(travelDuration(interval), duration, speed + '×');
    assert.ok(duration > 0 && duration < interval);
  }
});

test('时间轴与地图共用线性进度，起点前与抵达后不会越界', () => {
  const start = 9876.25;
  for (const duration of [MANUAL_TRAVEL_MS, travelDuration(DEFAULT_INTERVAL_MS)]) {
    const leg = {
      id: 1, from: stations.get('anh_1613_ninghai'), to: stations.get('anh_1613_tiantai'),
      startedAt: start, duration,
    };
    for (const [elapsed, expected] of [[-1, 0], [0, 0], [.25, .25], [.5, .5], [.75, .75], [1, 1], [2, 1]]) {
      assert.equal(travelProgress(leg, start + elapsed * duration), expected);
    }
  }
});

test('零时长或负时长跳转在出发瞬间到站，进度不会出现 NaN', () => {
  for (const duration of [0, -1]) {
    const leg = { startedAt: 800, duration };
    assert.equal(travelProgress(leg, 799), 0);
    assert.equal(travelProgress(leg, 800), 1);
    assert.equal(travelProgress(leg, 801), 1);
  }
});

// score.py 输出 MPEG-1 Layer III，每帧有 1152 个采样。逐帧走到文件尾，
// 同时检查编码头、末帧截断和乐曲长度，无需安装音频播放器。
function inspectMp3(bytes, src) {
  const rates = [44100, 48000, 32000];
  const bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  let start = 0;
  if (bytes.toString('ascii', 0, 3) === 'ID3') {
    const tagSize = bytes.subarray(6, 10).reduce((n, byte) => n * 128 + byte, 0);
    start = 10 + tagSize + (bytes[5] & 0x10 ? 10 : 0);
  }
  const end = bytes.subarray(-128, -125).toString('ascii') === 'TAG' ? bytes.length - 128 : bytes.length;
  let seconds = 0;
  for (let pos = start; pos < end;) {
    const at = src + ' @ ' + pos;
    assert.ok(pos + 4 <= end, at);
    const header = bytes.readUInt32BE(pos);
    assert.equal(header >>> 17, 0x7ffd, at); // 同步位、MPEG-1、Layer III，允许有或无 CRC
    const kbps = bitrates[(header >>> 12) & 15];
    const rate = rates[(header >>> 10) & 3];
    const padding = (header >>> 9) & 1;
    assert.ok(kbps && rate, at);
    pos += Math.floor(144000 * kbps / rate) + padding;
    assert.ok(pos <= end, at + ' 帧不完整');
    seconds += 1152 / rate;
  }
  return { seconds, hash: createHash('sha256').update(bytes.subarray(start, end)).digest('hex') };
}

test('四首配乐均含连续完整的 MP3 帧，时长与编曲一致，音频内容互不重复', () => {
  // 与 score.py 的拍速、小节数及每小节拍数对应，预留编码器延迟。
  const lengths = {
    ridge: 24 * 4 * 60 / 68, river: 32 * 3 * 60 / 77,
    grotto: 20 * 4 * 60 / 57, cloister: 24 * 4 * 60 / 62,
  };
  const hashes = new Set();
  for (const track of TRACKS) {
    const { src } = SCORES[track];
    assert.equal(src, '/assets/music/' + track + '.mp3');
    const { seconds, hash } = inspectMp3(asset(src), src);
    assert.ok(Math.abs(seconds - lengths[track]) < 0.2, src + ' 时长异常，' + seconds.toFixed(2) + ' 秒');
    assert.ok(!hashes.has(hash), src + ' 音轨重复');
    hashes.add(hash);
  }
});


test('暂停时路程保持静止，继续时从原位置接续', async () => {
  const { pausePassage, resumePassage, travelProgress } = await import('../src/state/journey.ts');
  const leg = { duration: 2000, startedAt: 100 };
  const paused = pausePassage(leg, 600);
  assert.equal(travelProgress(paused, 12000), 0.25);
  assert.equal(pausePassage(paused, 11000), paused);
  const resumed = resumePassage(paused, 12000);
  assert.equal(travelProgress(resumed, 12000), 0.25);
  assert.equal(travelProgress(resumed, 13500), 1);
});
