import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnchorProperties } from '../types/xiake';

type AmbienceType = NonNullable<AnchorProperties['audioAmbience']>;

/**
 * 程序化 Web Audio 古典自然声景引擎
 * 零外部音频文件依赖，根据当前锚点环境自动切换：
 * - mountain_wind: 轻柔高山松风
 * - river_rush: 潺潺江溪流水
 * - cave_drip: 溶洞空谷滴水回响
 * - temple_bell: 远山古刹铜磬余韵
 */
export function useAmbienceAudio() {
  const [enabled, setEnabled] = useState(false);
  const [currentType, setCurrentType] = useState<AmbienceType>('mountain_wind');

  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const dripTimerRef = useRef<number | null>(null);

  const ensureContext = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Create warm pink-ish noise buffer
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.04;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.9;

    noise.connect(filter);
    filter.connect(master);
    noise.start();

    ctxRef.current = ctx;
    masterGainRef.current = master;
    filterRef.current = filter;
    return ctx;
  }, []);

  const playSealStampSound = useCallback(() => {
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }, [ensureContext]);

  const playTempleBell = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    [293.66, 587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.06 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2 - i * 0.5);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 3.3);
    });
  }, []);

  const playCaveDrip = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 780 + Math.random() * 450;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.08);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.38);
  }, []);

  const toggleAudio = useCallback(
    (forceState?: boolean) => {
      const next = forceState !== undefined ? forceState : !enabled;
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      setEnabled(next);
    },
    [enabled, ensureContext]
  );

  // Update sound profile when enabled or currentType changes
  useEffect(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    const filter = filterRef.current;
    if (dripTimerRef.current) {
      window.clearInterval(dripTimerRef.current);
      dripTimerRef.current = null;
    }

    if (!ctx || !master || !filter) return;

    const now = ctx.currentTime;
    if (!enabled) {
      master.gain.setTargetAtTime(0, now, 0.25);
      return;
    }

    if (currentType === 'mountain_wind') {
      filter.frequency.setTargetAtTime(360, now, 0.6);
      filter.Q.setTargetAtTime(1.1, now, 0.6);
      master.gain.setTargetAtTime(0.18, now, 0.4);
    } else if (currentType === 'river_rush') {
      filter.frequency.setTargetAtTime(920, now, 0.6);
      filter.Q.setTargetAtTime(0.55, now, 0.6);
      master.gain.setTargetAtTime(0.22, now, 0.4);
    } else if (currentType === 'cave_drip') {
      filter.frequency.setTargetAtTime(220, now, 0.6);
      filter.Q.setTargetAtTime(1.8, now, 0.6);
      master.gain.setTargetAtTime(0.14, now, 0.4);
      playCaveDrip();
      dripTimerRef.current = window.setInterval(playCaveDrip, 2400);
    } else if (currentType === 'temple_bell') {
      filter.frequency.setTargetAtTime(300, now, 0.6);
      filter.Q.setTargetAtTime(1.4, now, 0.6);
      master.gain.setTargetAtTime(0.14, now, 0.4);
      playTempleBell();
    }

    return () => {
      if (dripTimerRef.current) {
        window.clearInterval(dripTimerRef.current);
      }
    };
  }, [enabled, currentType, playCaveDrip, playTempleBell]);

  return {
    enabled,
    currentType,
    setCurrentType,
    toggleAudio,
    playSealStampSound,
  };
}
