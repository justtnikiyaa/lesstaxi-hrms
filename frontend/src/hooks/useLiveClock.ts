'use client';

import { useSyncExternalStore } from 'react';

let clockNow = Date.now();
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (!clockTimer) {
    clockNow = Date.now();
    clockTimer = setInterval(() => {
      clockNow = Date.now();
      clockListeners.forEach((cb) => cb());
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClientClockSnapshot(): number {
  return clockNow;
}

function getServerClockSnapshot(): number | null {
  return null;
}

/**
 * Hydration-safe 1-second live clock hook. Returns `null` during SSR and epoch ms on the client.
 */
export function useLiveClock(): number | null {
  return useSyncExternalStore(subscribeClock, getClientClockSnapshot, getServerClockSnapshot);
}
