import { useState, useRef, useCallback, useEffect } from "react";
import { useRateLimiter } from "./useRateLimiter";
import type { ConvertResult } from "@/types";

export interface QueueItem {
  id: string;
  cookies: string;
  fileName?: string;
  status: "pending" | "processing" | "done" | "failed";
  result?: ConvertResult;
  error?: string | null;
  slotId: string;
}

interface UseQueueManagerReturn {
  queue: QueueItem[];
  queueCount: number;
  isProcessing: boolean;
  cooldownRemaining: number;
  requestCount: number;
  limit: number;
  addToQueue: (items: Omit<QueueItem, "id" | "status">[]) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  startProcessing: () => void;
  pauseProcessing: () => void;
  resumeProcessing: () => void;
  isPaused: boolean;
  processedCount: number;
  failedCount: number;
  totalProcessed: number;
}

let nextQueueId = 1;

export function useQueueManager(
  convertFn: (cookies: string, slotId: string) => Promise<ConvertResult>
): UseQueueManagerReturn {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);

  const convertFnRef = useRef(convertFn);
  convertFnRef.current = convertFn;

  const queueRef = useRef(queue);
  queueRef.current = queue;

  const processingRef = useRef(false);
  const pausedRef = useRef(false);

  const { tryRequest, cooldownRemaining, requestCount, limit } =
    useRateLimiter();

  const updateQueueItem = useCallback(
    (id: string, updates: Partial<QueueItem>) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        )
      );
    },
    []
  );

  const processNext = useCallback(async () => {
    if (pausedRef.current || processingRef.current) return;

    const pending = queueRef.current.find((item) => item.status === "pending");
    if (!pending) {
      setIsProcessing(false);
      processingRef.current = false;
      return;
    }

    processingRef.current = true;
    setIsProcessing(true);

    updateQueueItem(pending.id, { status: "processing" });

    while (pausedRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const can = tryRequest();
    if (!can) {
      updateQueueItem(pending.id, { status: "pending" });
      const waitTime = (cooldownRemaining + 1) * 1000;
      await new Promise((resolve) => setTimeout(resolve, waitTime));
      processingRef.current = false;
      processNext();
      return;
    }

    try {
      const result = await convertFnRef.current(pending.cookies, pending.slotId);
      if (result.ok) {
        updateQueueItem(pending.id, {
          status: "done",
          result,
        });
        setProcessedCount((c) => c + 1);
      } else {
        updateQueueItem(pending.id, {
          status: "failed",
          error: result.error || "转换失败",
          result,
        });
        setFailedCount((c) => c + 1);
      }
    } catch (err) {
      updateQueueItem(pending.id, {
        status: "failed",
        error: err instanceof Error ? err.message : "网络请求失败",
      });
      setFailedCount((c) => c + 1);
    }

    processingRef.current = false;
    processNext();
  }, [tryRequest, cooldownRemaining, updateQueueItem]);

  useEffect(() => {
    if (isProcessing && !isPaused && !pausedRef.current) {
      processNext();
    }
  }, [isProcessing, isPaused, queue, processNext]);

  const addToQueue = useCallback(
    (items: Omit<QueueItem, "id" | "status">[]) => {
      const newItems: QueueItem[] = items.map((item) => ({
        ...item,
        id: `queue-${nextQueueId++}-${Date.now()}`,
        status: "pending" as const,
      }));
      setQueue((prev) => [...prev, ...newItems]);
    },
    []
  );

  const removeFromQueue = useCallback((id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
    setProcessedCount(0);
    setFailedCount(0);
  }, []);

  const startProcessing = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
    if (!processingRef.current) {
      processNext();
    }
  }, [processNext]);

  const pauseProcessing = useCallback(() => {
    pausedRef.current = true;
    setIsPaused(true);
  }, []);

  const resumeProcessing = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
    if (!processingRef.current) {
      processNext();
    }
  }, [processNext]);

  const pendingCount = queue.filter((item) => item.status === "pending").length;

  return {
    queue,
    queueCount: pendingCount,
    isProcessing,
    cooldownRemaining,
    requestCount,
    limit,
    addToQueue,
    removeFromQueue,
    clearQueue,
    startProcessing,
    pauseProcessing,
    resumeProcessing,
    isPaused,
    processedCount,
    failedCount,
    totalProcessed: processedCount + failedCount,
  };
}