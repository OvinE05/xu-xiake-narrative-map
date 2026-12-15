import { useCallback, useEffect, useRef, useState } from 'react';
import { parseMusicChoice, SCORES, type Track, type MusicChoice } from '../state/music';

const LEVEL = 'xiake_music_volume';
const PIECE = 'xiake_music_choice';
type Status = 'idle' | 'loading' | 'playing' | 'failed';
function saved(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function createPlayer(report: (status: Status) => void) {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  type Voice = { track: Track; source: AudioBufferSourceNode; bus: GainNode; origin: number };
  let active: Voice | undefined;
  const voices = new Set<Voice>();
  const positions = new Map<Track, number>();
  let pending: AbortController | undefined;
  let pauseTimer = 0;
  let disposed = false;
  let awake = false;

  function release(voice: Voice) {
    voice.source.onended = null;
    voice.source.disconnect();
    voice.bus.disconnect();
    voices.delete(voice);
  }

  // 只保留正在演奏与尚未淡出的音轨。重访同一场景从离开时的乐句接续。
  function play(track: Track, buffer: AudioBuffer) {
    const now = ctx.currentTime;
    const fade = active ? 1.85 : .24;
    for (const v of voices) {
      if (v === active) continue;
      const level = v.bus.gain.value;
      v.bus.gain.cancelScheduledValues(now);
      v.bus.gain.setValueAtTime(level, now);
      v.bus.gain.linearRampToValueAtTime(0, now + .16);
      v.source.stop(now + .18);
    }
    if (active) {
      const prev = active;
      positions.set(prev.track, (now - prev.origin) % prev.source.buffer!.duration);
      const gain = prev.bus.gain;
      const at = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(at, now);
      gain.linearRampToValueAtTime(0, now + fade);
      prev.source.stop(now + fade + .035);
    }
    const bus = ctx.createGain();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(bus).connect(master);
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + fade);
    const offset = positions.get(track) ?? 0;
    const voice = { track, source, bus, origin: now - offset };
    source.onended = () => release(voice);
    source.start(now, offset);
    voices.add(voice);
    active = voice;
    report('playing');
  }

  async function select(track: Track, audible: boolean) {
    pending?.abort();
    pending = undefined;
    awake = audible;
    window.clearTimeout(pauseTimer);
    if (!audible) {
      master.gain.setTargetAtTime(0, ctx.currentTime, .04);
      const pause = () => { if (!awake && !disposed) void ctx.suspend().catch(() => {}); };
      if (document.hidden) pause();
      else pauseTimer = window.setTimeout(pause, 240);
      return;
    }
    const request = new AbortController();
    pending = request;
    const timeout = window.setTimeout(() => {
      if (pending !== request || disposed) return;
      pending = undefined;
      request.abort();
      report('failed');
    }, 14000);
    request.signal.addEventListener('abort', () => window.clearTimeout(timeout), { once: true });
    // 浏览器拒绝自动恢复时 resume() 可能一直挂起，不让界面长时间停在载入状态。
    const wakeTimer = window.setTimeout(() => {
      if (pending !== request || disposed || ctx.state === 'running') return;
      pending = undefined;
      request.abort();
      report('failed');
    }, 2500);
    try {
      const resumed = ctx.resume();
      if (!active || active.track !== track) report('loading');
      await resumed;
      if (pending !== request || disposed) return;
      if (active?.track === track) { report('playing'); return; }
      const response = await fetch(SCORES[track].src, { signal: request.signal });
      if (!response.ok) throw new Error('乐曲载入失败');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (pending !== request || disposed) return;
      if (request.signal.aborted) throw new Error('乐曲解码超时');
      play(track, buffer);
    } catch {
      if (pending === request && !disposed) report('failed');
    } finally {
      window.clearTimeout(wakeTimer);
      window.clearTimeout(timeout);
      if (pending === request) pending = undefined;
    }
  }

  return {
    select,
    wake: () => { void ctx.resume().catch(() => {}); },
    level(volume: number, reading: boolean) {
      if (awake) master.gain.setTargetAtTime((volume / 100) * (reading ? .55 : 1), ctx.currentTime, .105);
    },
    stamp() {
      if (!awake || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const tap = ctx.createOscillator();
      const envelope = ctx.createGain();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(170, now);
      tap.frequency.exponentialRampToValueAtTime(57, now + .085);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(.24, now + .003);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + .145);
      tap.connect(envelope).connect(master);
      tap.onended = () => { tap.disconnect(); envelope.disconnect(); };
      tap.start(now);
      tap.stop(now + .16);
    },
    dispose() {
      disposed = true;
      pending?.abort();
      window.clearTimeout(pauseTimer);
      for (const voice of voices) {
        voice.source.stop();
        release(voice);
      }
      master.disconnect();
      void ctx.close().catch(() => {});
    },
  };
}

export function useAmbienceAudio(scene: Track, reading: boolean, suspended = false) {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [visible, setVisible] = useState(() => !document.hidden);
  const [choice, setChoice] = useState<MusicChoice>(() => parseMusicChoice(saved(PIECE)));
  const [volume, setVolume] = useState(() => {
    const v = Number(saved(LEVEL));
    return v > 0 && v <= 100 ? v : 58;
  });
  const engine = useRef<ReturnType<typeof createPlayer> | null>(null);
  const track = choice === 'auto' ? scene : choice;
  const toggleAudio = useCallback((force?: boolean) => {
    const next = force ?? !enabled;
    if (next === enabled) return;
    if (next) {
      try {
        engine.current ??= createPlayer(value => {
          setStatus(value);
          if (value === 'failed') setEnabled(false);
        });
        engine.current.wake();
      } catch { setStatus('failed'); return; }
      setStatus('loading');
    } else setStatus('idle');
    setEnabled(next);
  }, [enabled]);

  useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    void engine.current?.select(track, enabled && visible && !suspended);
  }, [track, enabled, visible, suspended]);
  useEffect(() => {
    engine.current?.level(volume, reading);
  }, [volume, reading, enabled, visible, track, suspended]);
  useEffect(() => {
    try {
      localStorage.setItem(LEVEL, String(volume));
      localStorage.setItem(PIECE, choice);
    } catch { /* 关闭存储时保留本次设置 */ }
  }, [volume, choice]);

  return {
    enabled, track, status, choice, volume, toggleAudio, setVolume,
    choose(value: MusicChoice) {
      setChoice(value);
      if (!enabled) toggleAudio(true);
    },
    playSealStampSound: () => engine.current?.stamp(),
  };
}

export type MusicControls = ReturnType<typeof useAmbienceAudio>;
