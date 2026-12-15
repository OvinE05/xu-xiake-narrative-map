import type { AnchorFeature, JourneySceneType } from '../types/xiake';
import type { LabTab } from './atlasState';

export const SCORES = {
  ridge:    { name: '晴岚', instruments: '古琴 · 洞箫', src: '/assets/music/ridge.mp3' },
  river:    { name: '兰舟', instruments: '古筝 · 竹笛', src: '/assets/music/river.mp3' },
  grotto:   { name: '石泉', instruments: '埙 · 琴泛音', src: '/assets/music/grotto.mp3' },
  cloister: { name: '松庭', instruments: '古琴 · 磬', src: '/assets/music/cloister.mp3' },
} as const;

export type Track = keyof typeof SCORES;
export type MusicChoice = 'auto' | Track;
export const TRACKS = Object.keys(SCORES) as Track[];

const SCENES: Record<JourneySceneType, Track> = {
  rain: 'ridge', snow: 'ridge', tiger: 'ridge', boat: 'river',
  bandit: 'grotto', hardship: 'cloister', cave: 'grotto', volcano: 'grotto',
};
const LABS: Record<LabTab, Track> = {
  river: 'river', karst: 'grotto', elevation: 'ridge', analytics: 'cloister',
};

export function musicFor(anchor: AnchorFeature | null, scene?: JourneySceneType, lab?: LabTab): Track {
  if (scene) return SCENES[scene];
  if (lab) return LABS[lab];
  if (!anchor) return 'cloister';
  const p = anchor.properties;
  if (p.id === 'anh_1639_baoshan_starve') return 'cloister';
  if (p.id === 'anh_1637_xiangjiang_rob' || p.categories.includes('volcano_geothermal') ||
      p.audioAmbience === 'cave_drip') return 'grotto';
  if (p.audioAmbience === 'temple_bell') return 'cloister';
  return p.audioAmbience === 'river_rush' ? 'river' : 'ridge';
}

export function parseMusicChoice(value: string | null): MusicChoice {
  return TRACKS.find(track => track === value) ?? 'auto';
}

