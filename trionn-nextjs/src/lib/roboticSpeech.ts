"use client";

export type RoboticSpeechKey =
  | "identifying"
  | "detected"
  | "intro"
  | "create"
  | "vision"
  | "budget"
  | "review"
  | "submitted";

const SPEECH_TEXT: Record<RoboticSpeechKey, string> = {
  identifying: "Identifying.",
  detected: "Detected.",
  intro: "Let's start with the basics.",
  create: "What would you like to create?",
  vision: "Tell us about your vision.",
  budget: "What's the investment range?",
  review: "Ready to connect.",
  submitted: "The conversation begins.",
};

const audioCache = new Map<string, HTMLAudioElement>();
let currentAudio: HTMLAudioElement | null = null;
let currentEndedHandler: (() => void) | null = null;
let silentPrimer: HTMLAudioElement | null = null;

function getAudio(key: RoboticSpeechKey): HTMLAudioElement {
  let el = audioCache.get(key);
  if (!el) {
    el = new Audio(`/audio/voice/${key}.mp3`);
    el.preload = "auto";
    audioCache.set(key, el);
  }
  return el;
}

export function cancelRoboticSpeech() {
  if (currentAudio) {
    if (currentEndedHandler) {
      currentAudio.removeEventListener("ended", currentEndedHandler);
    }
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
  }
  currentAudio = null;
  currentEndedHandler = null;
}

export function primeRoboticSpeech() {
  for (const key of Object.keys(SPEECH_TEXT) as RoboticSpeechKey[]) {
    try {
      getAudio(key).load();
    } catch {}
  }
  if (!silentPrimer) {
    silentPrimer = new Audio(
      "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQIAAAAAAA=="
    );
    silentPrimer.preload = "auto";
  }
  silentPrimer.muted = true;
  silentPrimer.volume = 0;
  silentPrimer.play().catch(() => {});
}

export function speakRobotic(
  key: RoboticSpeechKey,
  enabled: boolean,
  opts: { onEnd?: () => void } = {}
) {
  if (!enabled) {
    opts.onEnd?.();
    return;
  }
  cancelRoboticSpeech();
  const el = getAudio(key);
  try {
    el.currentTime = 0;
  } catch {}
  el.volume = 1;
  currentAudio = el;

  const onEnded = () => {
    el.removeEventListener("ended", onEnded);
    if (currentAudio === el) {
      currentAudio = null;
      currentEndedHandler = null;
    }
    opts.onEnd?.();
  };
  currentEndedHandler = onEnded;
  el.addEventListener("ended", onEnded);
  el.play().catch(() => {
    el.removeEventListener("ended", onEnded);
    if (currentAudio === el) {
      currentAudio = null;
      currentEndedHandler = null;
    }
    opts.onEnd?.();
  });
}
