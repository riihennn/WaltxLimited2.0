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

interface SiteSoundContextValue {
  soundEnabled: boolean;
  setSoundEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSound: () => void;
}

const SiteSoundContext = createContext<SiteSoundContextValue | null>(null);

export function SiteSoundProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const enabledRef = useRef(soundEnabled);
  useEffect(() => {
    enabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const pausedForTransition = useRef(false);
  const pausedForHidden = useRef(false);

  useEffect(() => {
    const onStart = () => {
      if (enabledRef.current) pausedForTransition.current = true;
      setSoundEnabled(false);
    };
    const onComplete = () => {
      if (pausedForTransition.current) {
        pausedForTransition.current = false;
        if (typeof document !== "undefined" && document.hidden) {
          pausedForHidden.current = true;
        } else {
          setSoundEnabled(true);
        }
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (enabledRef.current) pausedForHidden.current = true;
        document.querySelectorAll("audio").forEach((el) => {
          if (!el.paused) el.pause();
        });
        setSoundEnabled(false);
      } else if (pausedForHidden.current) {
        pausedForHidden.current = false;
        setSoundEnabled(true);
      }
    };

    window.addEventListener("trionn-transition:start", onStart);
    window.addEventListener("trionn-transition:complete", onComplete);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("trionn-transition:start", onStart);
      window.removeEventListener("trionn-transition:complete", onComplete);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const value = useMemo(
    () => ({ soundEnabled, setSoundEnabled, toggleSound }),
    [soundEnabled, toggleSound]
  );

  return (
    <SiteSoundContext.Provider value={value}>
      {children}
    </SiteSoundContext.Provider>
  );
}

export function useSiteSound() {
  const ctx = useContext(SiteSoundContext);
  if (!ctx) {
    throw new Error("useSiteSound must be used within SiteSoundProvider");
  }
  return ctx;
}
