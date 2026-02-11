'use client';

import { useEffect, useRef } from 'react';

export function useRaf(callback: (timestamp: number) => void): void {
  const callbackRef = useRef(callback);

  callbackRef.current = callback;

  useEffect(() => {
    let rafId = 0;

    const tick = (timestamp: number) => {
      callbackRef.current(timestamp);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);
}
