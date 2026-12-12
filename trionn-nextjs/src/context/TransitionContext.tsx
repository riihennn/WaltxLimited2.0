"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { scheduleAboutTrionnReady } from "@/lib/transitionEvents";

export type TransitionPhase = "loader" | "idle" | "sweep-in" | "label-show" | "sweep-out";

interface TransitionContextValue {
  isLoaderComplete: boolean;
  markLoaderComplete: () => void;
  phase: TransitionPhase;
  setPhase: React.Dispatch<React.SetStateAction<TransitionPhase>>;
  transitionLabel: string;
  setTransitionLabel: React.Dispatch<React.SetStateAction<string>>;
  isContentVisible: boolean;
  setContentVisible: React.Dispatch<React.SetStateAction<boolean>>;
  beltsClosed: () => Promise<void>;
  notifyBeltsClosed: () => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

export function TransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoaderComplete, setIsLoaderComplete] = useState(false);
  const [phase, setPhase] = useState<TransitionPhase>("loader");
  const [transitionLabel, setTransitionLabel] = useState("");
  const [isContentVisible, setContentVisible] = useState(false);

  useEffect(() => {
    if (phase === "sweep-in") {
      window.dispatchEvent(new CustomEvent("trionn-transition:start"));
    }
  }, [phase]);

  const beltsResolver = useRef<(() => void) | null>(null);

  const markLoaderComplete = useCallback(() => {
    setIsLoaderComplete(true);
    setContentVisible(true);
    setPhase("idle");
    if (window.location.pathname === "/about") {
      scheduleAboutTrionnReady("loader");
    } else {
      document.documentElement.dataset.trionnReady = "true";
      window.dispatchEvent(new CustomEvent("trionn-loader:complete"));
    }
  }, []);

  const beltsClosed = useCallback(
    () =>
      new Promise<void>((resolve) => {
        beltsResolver.current = resolve;
      }),
    []
  );

  const notifyBeltsClosed = useCallback(() => {
    window.dispatchEvent(new CustomEvent("trionn-transition:belts-closed"));
    beltsResolver.current?.();
    beltsResolver.current = null;
  }, []);

  const value = useMemo(
    () => ({
      isLoaderComplete,
      markLoaderComplete,
      phase,
      setPhase,
      transitionLabel,
      setTransitionLabel,
      isContentVisible,
      setContentVisible,
      beltsClosed,
      notifyBeltsClosed,
    }),
    [
      isLoaderComplete,
      markLoaderComplete,
      phase,
      transitionLabel,
      isContentVisible,
      beltsClosed,
      notifyBeltsClosed,
    ]
  );

  return (
    <TransitionContext.Provider value={value}>
      {children}
    </TransitionContext.Provider>
  );
}

export function useTransition() {
  const ctx = useContext(TransitionContext);
  if (!ctx) {
    throw new Error("useTransition must be used within TransitionProvider");
  }
  return ctx;
}
