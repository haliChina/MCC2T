import { useState, useRef, useCallback, useEffect } from "react";

const LIMIT = 20;
const WINDOW_MS = 5 * 60 * 1000;

export interface UseRateLimiterReturn {
  canProceed: boolean;
  cooldownRemaining: number;
  requestCount: number;
  limit: number;
  windowMs: number;
  tryRequest: () => boolean;
}

export function useRateLimiter(): UseRateLimiterReturn {
  const [requestCount, setRequestCount] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const timestampsRef = useRef<number[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const cutoff = now - WINDOW_MS;
      const before = timestampsRef.current.length;
      timestampsRef.current = timestampsRef.current.filter((t) => t > cutoff);
      const removed = before - timestampsRef.current.length;

      if (removed > 0) {
        setRequestCount(timestampsRef.current.length);
      }

      if (timestampsRef.current.length > 0) {
        const oldest = timestampsRef.current[0];
        const nextAvailable = oldest + WINDOW_MS;
        const remaining = Math.max(0, Math.ceil((nextAvailable - now) / 1000));
        setCooldownRemaining(remaining);
      } else {
        setCooldownRemaining(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const tryRequest = useCallback((): boolean => {
    const now = Date.now();
    const cutoff = now - WINDOW_MS;
    timestampsRef.current = timestampsRef.current.filter((t) => t > cutoff);

    if (timestampsRef.current.length >= LIMIT) {
      return false;
    }

    timestampsRef.current.push(now);
    setRequestCount(timestampsRef.current.length);
    return true;
  }, []);

  const canProceed = requestCount < LIMIT && cooldownRemaining === 0;

  return {
    canProceed,
    cooldownRemaining,
    requestCount,
    limit: LIMIT,
    windowMs: WINDOW_MS,
    tryRequest,
  };
}