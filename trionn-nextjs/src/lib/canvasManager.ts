"use client";

import gsap from "gsap";

interface CanvasEntry {
  fn: (nowMs: number) => void;
  active: boolean;
  name?: string;
  suspendReasons: Set<string>;
}

class CanvasManager {
  private entries = new Map<number, CanvasEntry>();
  private namesToId = new Map<string, number>();
  private nextId = 1;
  private isRunning = false;
  private tabHidden = false;

  constructor() {
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        this.tabHidden = document.hidden;
        if (!this.tabHidden) this.ensureRunning();
      });
    }
  }

  register(fn: (nowMs: number) => void, active = true, name?: string) {
    const id = this.nextId++;
    this.entries.set(id, {
      fn,
      active,
      name,
      suspendReasons: new Set(),
    });
    if (name) this.namesToId.set(name, id);
    if (active) this.ensureRunning();
    return id;
  }

  unregister(id: number) {
    const entry = this.entries.get(id);
    if (entry?.name) this.namesToId.delete(entry.name);
    this.entries.delete(id);
  }

  setActive(id: number, active: boolean) {
    const entry = this.entries.get(id);
    if (entry) {
      entry.active = active;
      if (this.isEffectivelyActive(entry)) this.ensureRunning();
    }
  }

  suspend(idOrName: number | string, reason: string) {
    const entry = this.resolve(idOrName);
    if (entry) entry.suspendReasons.add(reason);
  }

  resume(idOrName: number | string, reason: string) {
    const entry = this.resolve(idOrName);
    if (entry) {
      entry.suspendReasons.delete(reason);
      if (this.isEffectivelyActive(entry)) this.ensureRunning();
    }
  }

  private resolve(idOrName: number | string) {
    if (typeof idOrName === "number") return this.entries.get(idOrName);
    const id = this.namesToId.get(idOrName);
    return id !== undefined ? this.entries.get(id) : undefined;
  }

  private isEffectivelyActive(entry: CanvasEntry) {
    return entry.active && entry.suspendReasons.size === 0;
  }

  private ensureRunning() {
    if (!this.isRunning) {
      this.isRunning = true;
      gsap.ticker.add(this.tick);
    }
  }

  private tick = (timeSec: number) => {
    const nowMs = 1000 * timeSec;
    if (this.tabHidden) return;
    let anyActive = false;
    for (const entry of this.entries.values()) {
      if (this.isEffectivelyActive(entry)) {
        anyActive = true;
        entry.fn(nowMs);
      }
    }
    if (!anyActive) {
      gsap.ticker.remove(this.tick);
      this.isRunning = false;
    }
  };
}

let instance: CanvasManager | null = null;

export function getCanvasManager() {
  if (!instance) instance = new CanvasManager();
  return instance;
}
