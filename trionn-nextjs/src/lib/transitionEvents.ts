"use client";

import { useEffect, useState } from "react";

let readyTimer = 0;
let onIntroTextFinished: (() => void) | null = null;

export function cancelAboutTrionnReadySchedule() {
  if (onIntroTextFinished) {
    window.removeEventListener("trionn:intro-text-finished", onIntroTextFinished);
    onIntroTextFinished = null;
  }
  window.clearTimeout(readyTimer);
  readyTimer = 0;
  delete document.documentElement.dataset.trionnIntroTextDone;
  delete document.documentElement.dataset.trionnLionStart;
}

export function scheduleAboutTrionnReady(
  source: "loader" | "transition",
  timeoutMs = 4500
) {
  cancelAboutTrionnReadySchedule();
  onIntroTextFinished = () => {
    document.documentElement.dataset.trionnReady = "true";
    window.dispatchEvent(
      new CustomEvent(
        source === "loader"
          ? "trionn-loader:complete"
          : "trionn-transition:complete"
      )
    );
    cancelAboutTrionnReadySchedule();
  };
  window.addEventListener("trionn:intro-text-finished", onIntroTextFinished, {
    once: true,
  });
  readyTimer = window.setTimeout(onIntroTextFinished, timeoutMs);
}

export function useTransitionEarlyStart() {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (document.documentElement.dataset.trionnReady === "true") {
      queueMicrotask(() => {
        if (!cancelled) setStarted(true);
      });
    }
    const onEarly = () => setStarted(true);
    const onStart = () => {
      delete document.documentElement.dataset.trionnIntroTextDone;
      delete document.documentElement.dataset.trionnLionStart;
      setStarted(false);
    };
    const onComplete = () => setStarted(true);

    window.addEventListener("trionn-transition:early-start", onEarly);
    window.addEventListener("trionn-loader:complete", onComplete);
    window.addEventListener("trionn-transition:complete", onComplete);
    window.addEventListener("trionn-transition:start", onStart);

    return () => {
      cancelled = true;
      window.removeEventListener("trionn-transition:early-start", onEarly);
      window.removeEventListener("trionn-loader:complete", onComplete);
      window.removeEventListener("trionn-transition:complete", onComplete);
      window.removeEventListener("trionn-transition:start", onStart);
    };
  }, []);

  return started;
}

export function useTransitionReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (document.documentElement.dataset.trionnReady === "true") {
      queueMicrotask(() => {
        if (!cancelled) setReady(true);
      });
    }
    const onComplete = () => {
      document.documentElement.dataset.trionnReady = "true";
      setReady(true);
    };
    const onStart = () => {
      cancelAboutTrionnReadySchedule();
      delete document.documentElement.dataset.trionnIntroTextDone;
      delete document.documentElement.dataset.trionnLionStart;
      document.documentElement.dataset.trionnReady = "false";
      setReady(false);
    };

    window.addEventListener("trionn-loader:complete", onComplete);
    window.addEventListener("trionn-transition:complete", onComplete);
    window.addEventListener("trionn-transition:start", onStart);

    return () => {
      cancelled = true;
      window.removeEventListener("trionn-loader:complete", onComplete);
      window.removeEventListener("trionn-transition:complete", onComplete);
      window.removeEventListener("trionn-transition:start", onStart);
    };
  }, []);

  return ready;
}
