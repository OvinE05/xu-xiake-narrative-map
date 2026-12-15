import type { AnchorFeature } from '../types/xiake';

export interface Passage {
  id: number;
  from: AnchorFeature;
  to: AnchorFeature;
  startedAt: number;
  duration: number;
  pausedAt?: number;
}

export const MANUAL_TRAVEL_MS = 4200;
export const DEFAULT_INTERVAL_MS = 6500;

export function travelDuration(interval: number) {
  return Math.min(3800, Math.round(interval * 2800 / DEFAULT_INTERVAL_MS));
}

export function travelProgress(leg: Passage, now: number) {
  const elapsed = (leg.pausedAt ?? now) - leg.startedAt;
  if (leg.duration <= 0) return elapsed >= 0 ? 1 : 0;
  return Math.max(0, Math.min(1, elapsed / leg.duration));
}


export function pausePassage(leg: Passage, now: number): Passage {
  return leg.pausedAt === undefined ? { ...leg, pausedAt: now } : leg;
}

export function resumePassage(leg: Passage, now: number): Passage {
  if (leg.pausedAt === undefined) return leg;
  return { ...leg, startedAt: leg.startedAt + now - leg.pausedAt, pausedAt: undefined };
}
