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

export function cancelRoboticSpeech() {}

export function primeRoboticSpeech() {}

export function speakRobotic(
  _key: RoboticSpeechKey,
  _enabled: boolean,
  opts: { onEnd?: () => void } = {}
) {
  opts.onEnd?.();
}
