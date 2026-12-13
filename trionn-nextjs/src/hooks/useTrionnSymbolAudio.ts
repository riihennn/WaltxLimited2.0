"use client";

import { useCallback, useRef } from "react";

const noop = () => {};

export function useTrionnSymbolAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(false);
  const sparkCooldownRef = useRef(0);
  const wooshGainRef = useRef<GainNode | null>(null);
  const hoverAudioCtxRef = useRef<AudioContext | null>(null);
  const wooshNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const wooshAutoStartedRef = useRef(false);

  const setSoundEnabled = useCallback((_val: boolean) => {
    soundEnabledRef.current = false;
  }, []);

  const didSparkSoundStart = useCallback(() => false, []);

  const playSparkSound = useCallback((_opts?: { sound?: boolean }) => {}, []);
  const stopSparkSound = useCallback((_fade?: number) => {}, []);

  return {
    soundEnabledRef,
    setSoundEnabled,
    startVibrateSound: noop,
    stopVibrateSound: noop,
    playExplodeSound: noop,
    stopExplodeSound: noop,
    playJoinSound: noop,
    startWooshSound: noop,
    stopWooshSound: noop,
    autoStartWoosh: noop,
    playSparkSound,
    playHoverBeep: noop,
    preloadSparkBuffer: noop,
    stopSparkSound,
    didSparkSoundStart,
    initHoverAudio: noop,
    stopAllSounds: noop,
    sparkCooldownRef,
    wooshGainRef,
    audioCtxRef,
    hoverAudioCtxRef,
    wooshNodeRef,
    wooshAutoStartedRef,
  };
}
