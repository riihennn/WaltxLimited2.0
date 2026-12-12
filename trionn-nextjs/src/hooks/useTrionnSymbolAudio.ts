"use client";

import { useCallback, useEffect, useRef } from "react";

export function useTrionnSymbolAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(false);
  const unlockedRef = useRef(false);

  const ensureCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    if (unlockedRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  useEffect(() => {
    const unlock = () => {
      unlockedRef.current = true;
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    };
    const events = ["pointerdown", "touchstart", "keydown"] as const;
    events.forEach((ev) =>
      window.addEventListener(ev, unlock, { once: true, passive: true })
    );
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, unlock));
    };
  }, []);

  const loadAudio = useCallback(
    (url: string, cb: (buf: AudioBuffer) => void) => {
      const ctx = ensureCtx();
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then(cb)
        .catch((err) => console.warn("Audio load error", url, err));
    },
    [ensureCtx]
  );

  const vibrateNodeRef = useRef<ScriptProcessorNode | null>(null);
  const vibrateGainRef = useRef<GainNode | null>(null);

  const startVibrateSound = useCallback(() => {
    if (!soundEnabledRef.current || vibrateNodeRef.current) return;
    const ctx = ensureCtx();
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    let lastOut = 0;
    proc.onaudioprocess = (e) => {
      const out = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < 4096; i++) {
        const white = 2 * Math.random() - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 3.5;
      }
    };
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 80;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.1);
    proc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    vibrateNodeRef.current = proc;
    vibrateGainRef.current = gain;
  }, [ensureCtx]);

  const stopVibrateSound = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (vibrateGainRef.current && ctx) {
      vibrateGainRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
      setTimeout(() => {
        if (vibrateNodeRef.current) {
          vibrateNodeRef.current.disconnect();
          vibrateNodeRef.current = null;
        }
        vibrateGainRef.current = null;
      }, 200);
    }
  }, []);

  const explodeBufRef = useRef<AudioBuffer | null>(null);
  const explodeSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const explodeGainRef = useRef<GainNode | null>(null);

  const playExplodeSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const trigger = (buf: AudioBuffer) => {
      const ctx = ensureCtx();
      if (explodeSrcRef.current) {
        try {
          explodeSrcRef.current.stop();
        } catch {}
        explodeSrcRef.current = null;
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.9, ctx.currentTime);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      explodeSrcRef.current = src;
      explodeGainRef.current = gain;
      src.onended = () => {
        explodeSrcRef.current = null;
        explodeGainRef.current = null;
      };
    };
    if (explodeBufRef.current) trigger(explodeBufRef.current);
    else
      loadAudio("/assets/glass-shatter.mp3", (buf) => {
        explodeBufRef.current = buf;
        trigger(buf);
      });
  }, [ensureCtx, loadAudio]);

  const stopExplodeSound = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (explodeGainRef.current && ctx) {
      explodeGainRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
      setTimeout(() => {
        if (explodeSrcRef.current) {
          try {
            explodeSrcRef.current.stop();
          } catch {}
          explodeSrcRef.current = null;
        }
        explodeGainRef.current = null;
      }, 150);
    }
  }, []);

  const joinBufRef = useRef<AudioBuffer | null>(null);
  const playJoinSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const trigger = (buf: AudioBuffer) => {
      const ctx = ensureCtx();
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.7, ctx.currentTime);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    };
    if (joinBufRef.current) trigger(joinBufRef.current);
    else
      loadAudio("/assets/join-zoom.mp3", (buf) => {
        joinBufRef.current = buf;
        trigger(buf);
      });
  }, [ensureCtx, loadAudio]);

  const wooshBufRef = useRef<AudioBuffer | null>(null);
  const wooshNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const wooshGainRef = useRef<GainNode | null>(null);
  const wooshLoadingRef = useRef(false);
  const wooshAutoStartedRef = useRef(false);

  const startWooshSound = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const ctx = ensureCtx();
    if (wooshNodeRef.current && wooshGainRef.current) {
      wooshGainRef.current.gain.cancelScheduledValues(ctx.currentTime);
      wooshGainRef.current.gain.setValueAtTime(
        wooshGainRef.current.gain.value,
        ctx.currentTime
      );
      wooshGainRef.current.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 0.8);
      return;
    }
    if (wooshLoadingRef.current) return;
    wooshLoadingRef.current = true;
    const trigger = (buf: AudioBuffer) => {
      wooshLoadingRef.current = false;
      const c = ensureCtx();
      const gain = c.createGain();
      gain.gain.setValueAtTime(0, c.currentTime);
      gain.gain.linearRampToValueAtTime(0.7, c.currentTime + 0.8);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      gain.connect(c.destination);
      src.start();
      wooshNodeRef.current = src;
      wooshGainRef.current = gain;
    };
    if (wooshBufRef.current) trigger(wooshBufRef.current);
    else
      loadAudio("/assets/woosh-loop.mp3", (buf) => {
        wooshBufRef.current = buf;
        trigger(buf);
      });
  }, [ensureCtx, loadAudio]);

  const stopWooshSound = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!wooshGainRef.current || !wooshNodeRef.current || !ctx) return;
    wooshAutoStartedRef.current = false;
    wooshGainRef.current.gain.cancelScheduledValues(ctx.currentTime);
    wooshGainRef.current.gain.setValueAtTime(
      wooshGainRef.current.gain.value,
      ctx.currentTime
    );
    wooshGainRef.current.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    const node = wooshNodeRef.current;
    wooshNodeRef.current = null;
    wooshGainRef.current = null;
    setTimeout(() => {
      try {
        node.stop();
      } catch {}
    }, 1600);
  }, []);

  const autoStartWoosh = useCallback(() => {
    if (!soundEnabledRef.current || wooshAutoStartedRef.current) return;
    wooshAutoStartedRef.current = true;
    const startLoop = (buf: AudioBuffer) => {
      if (!soundEnabledRef.current) return;
      const ctx = ensureCtx();
      const go = () => {
        if (!soundEnabledRef.current) return;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 2);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        wooshNodeRef.current = src;
        wooshGainRef.current = gain;
      };
      if (ctx.state === "suspended") ctx.resume().then(go).catch(() => {});
      else go();
    };
    if (wooshBufRef.current) startLoop(wooshBufRef.current);
    else
      loadAudio("/assets/woosh-loop.mp3", (buf) => {
        wooshBufRef.current = buf;
        startLoop(buf);
      });
  }, [ensureCtx, loadAudio]);

  const sparkBufRef = useRef<AudioBuffer | null>(null);
  const sparkLoadingRef = useRef(false);
  const sparkSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const sparkGainRef = useRef<GainNode | null>(null);
  const sparkCooldownRef = useRef(0);
  const sparkStartedRef = useRef(false);

  const preloadSparkBuffer = useCallback(() => {
    if (sparkBufRef.current || sparkLoadingRef.current) return;
    sparkLoadingRef.current = true;
    const ctx = ensureCtx();
    fetch("/assets/hero-spark.mp3")
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((buf) => {
        sparkBufRef.current = buf;
        sparkLoadingRef.current = false;
      })
      .catch((err) => {
        sparkLoadingRef.current = false;
        console.warn("Hero spark audio error (hero-spark.mp3)", err);
      });
  }, [ensureCtx]);

  const stopSparkSound = useCallback((fadeSec?: number) => {
    const ctx = audioCtxRef.current;
    const src = sparkSrcRef.current;
    const gain = sparkGainRef.current;
    sparkSrcRef.current = null;
    sparkGainRef.current = null;
    if (!src || !ctx) return;
    const dur = fadeSec ?? 0.035;
    try {
      if (gain) {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(1e-4, ctx.currentTime + dur);
      }
      setTimeout(() => {
        try {
          src.stop();
        } catch {}
      }, Math.max(20, 1000 * dur + 20));
    } catch {
      try {
        src.stop();
      } catch {}
    }
  }, []);

  const playSparkSound = useCallback(
    (opts?: { sound?: boolean }) => {
      sparkStartedRef.current = false;
      if (opts?.sound === false || !soundEnabledRef.current) return false;
      const ctx = ensureCtx();
      if (ctx.state === "suspended") ctx.resume();
      if (!sparkBufRef.current || sparkCooldownRef.current > 0) return false;
      stopSparkSound(0.015);
      try {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.16, ctx.currentTime);
        src.buffer = sparkBufRef.current;
        src.playbackRate.value = 1;
        src.connect(gain);
        gain.connect(ctx.destination);
        sparkSrcRef.current = src;
        sparkGainRef.current = gain;
        src.start(0);
        src.onended = () => {
          if (sparkSrcRef.current === src) {
            sparkSrcRef.current = null;
            sparkGainRef.current = null;
          }
        };
        sparkCooldownRef.current = 0.08;
        sparkStartedRef.current = true;
        return true;
      } catch {
        sparkSrcRef.current = null;
        sparkGainRef.current = null;
        return false;
      }
    },
    [ensureCtx, stopSparkSound]
  );

  const didSparkSoundStart = useCallback(() => {
    const val = sparkStartedRef.current;
    sparkStartedRef.current = false;
    return val;
  }, []);

  const hoverAudioCtxRef = useRef<AudioContext | null>(null);
  const hoverBufRef = useRef<AudioBuffer | null>(null);

  const initHoverAudio = useCallback(() => {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AC();
      hoverAudioCtxRef.current = ctx;
      fetch("/assets/hover-beep.mp3")
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((buf) => {
          hoverBufRef.current = buf;
        })
        .catch(() => {});
    } catch {}
  }, []);

  const playHoverBeep = useCallback(() => {
    if (soundEnabledRef.current && hoverBufRef.current && hoverAudioCtxRef.current) {
      try {
        const src = hoverAudioCtxRef.current.createBufferSource();
        const gain = hoverAudioCtxRef.current.createGain();
        src.buffer = hoverBufRef.current;
        src.connect(gain);
        gain.connect(hoverAudioCtxRef.current.destination);
        gain.gain.setValueAtTime(0.7, hoverAudioCtxRef.current.currentTime);
        src.start();
      } catch {}
    }
  }, []);

  const setSoundEnabled = useCallback((val: boolean) => {
    soundEnabledRef.current = val;
  }, []);

  const stopAllSounds = useCallback(() => {
    stopVibrateSound();
    stopWooshSound();
    stopExplodeSound();
    stopSparkSound(0.05);
  }, [stopVibrateSound, stopWooshSound, stopExplodeSound, stopSparkSound]);

  return {
    soundEnabledRef,
    setSoundEnabled,
    startVibrateSound,
    stopVibrateSound,
    playExplodeSound,
    stopExplodeSound,
    playJoinSound,
    startWooshSound,
    stopWooshSound,
    autoStartWoosh,
    playSparkSound,
    playHoverBeep,
    preloadSparkBuffer,
    stopSparkSound,
    didSparkSoundStart,
    initHoverAudio,
    stopAllSounds,
    sparkCooldownRef,
    wooshGainRef,
    audioCtxRef,
    hoverAudioCtxRef,
    wooshNodeRef,
    wooshAutoStartedRef,
  };
}
