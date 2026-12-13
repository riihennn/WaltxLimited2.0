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
  const [soundEnabled] = useState(false);
  const setSoundEnabled: React.Dispatch<React.SetStateAction<boolean>> = useCallback(
    () => {},
    []
  );
  const toggleSound = useCallback(() => {}, []);

  const value = useMemo(
    () => ({ soundEnabled, setSoundEnabled, toggleSound }),
    [soundEnabled, setSoundEnabled, toggleSound]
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
