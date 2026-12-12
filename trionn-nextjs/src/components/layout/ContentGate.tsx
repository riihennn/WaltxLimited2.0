"use client";

import React from "react";
import { useTransition } from "@/context/TransitionContext";

export function ContentGate({ children }: { children: React.ReactNode }) {
  const { isContentVisible, isLoaderComplete } = useTransition();

  return (
    <div
      style={{
        opacity: isContentVisible ? 1 : 0,
        visibility: isLoaderComplete || isContentVisible ? "visible" : "hidden",
        pointerEvents: isContentVisible ? "auto" : "none",
      }}
    >
      {children}
    </div>
  );
}

export default ContentGate;
