import { useState, useRef, useCallback } from "react";
import PixelBackground from "@/components/PixelBackground";
import MultiFileImportButton from "@/components/MultiFileImportButton";
import CookieSlotCard, { CookieSlotCardHandle } from "@/components/CookieSlotCard";
import BatchConvertButton from "@/components/BatchConvertButton";
import QueueStatusBar from "@/components/QueueStatusBar";
import { useQueueManager } from "@/hooks/useQueueManager";

const MAX_SLOTS = 5;

interface SlotEntry {
  id: string;
  cookies: string;
}

interface SlotState {
  loading: boolean;
  result: { ok: boolean; token?: string; error?: string; step?: string; warning?: string; confirmRequired?: boolean } | null;
  error: string | null;
  pendingWarning?: string;
  pendingCookies?: string;
}

let nextId = 1;
function generateId(): string {
  return `slot-${nextId++}-${Date.now()}`;
}

async function convertCookies(cookies: string, force = false): Promise<{
  ok: boolean;
  token?: string;
  error?: string;
  step?: string;
  warning?: string;
  confirmRequired?: boolean;
}> {
  try {
    const userRealUA = navigator.userAgent;
    const response = await fetch("/api/cookie-to-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cookies, ua: userRealUA, force }),
    });

    const data = await response.json();
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "网络请求失败",
      step: "unknown",
    };
  }
}

export default function Home() {
  const [slots, setSlots] = useState<SlotEntry[]>([
    { id: generateId(), cookies: "" },
  ]);
  const [slotStates, setSlotStates] = useState<Record<string, SlotState>>({});
  const [importedFileName, setImportedFileName] = useState("");

  const slotRefs = useRef<Map<string, CookieSlotCardHandle>>(new Map());

  const updateSlotState = useCallback(
    (slotId: string, updates: Partial<SlotState>) => {
      setSlotStates((prev) => ({
        ...prev,
        [slotId]: {
          ...prev[slotId],
          ...updates,
        } as SlotState,
      }));
    },
    []
  );

  const convertFn = useCallback(async (cookies: string, slotId: string) => {
    updateSlotState(slotId, { loading: true, result: null, error: null });
    try {
      const result = await convertCookies(cookies);
      updateSlotState(slotId, { loading: false, result, error: result.error || null });
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : "网络请求失败";
      updateSlotState(slotId, {
        loading: false,
        result: { ok: false, error },
        error,
      });
      return { ok: false, error };
    }
  }, [updateSlotState]);

  const {
    queue,
    queueCount,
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
  } = useQueueManager(convertFn);

  const setSlotRef = useCallback(
    (id: string) => (ref: CookieSlotCardHandle | null) => {
      if (ref) {
        slotRefs.current.set(id, ref);
      } else {
        slotRefs.current.delete(id);
      }
    },
    []
  );

  const updateSlot = useCallback((id: string, cookies: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, cookies } : s))
    );
  }, []);

  const addSlot = useCallback(() => {
    if (slots.length >= MAX_SLOTS) return;
    setSlots((prev) => [...prev, { id: generateId(), cookies: "" }]);
  }, [slots.length]);

  const removeSlot = useCallback(
    (id: string) => {
      setSlots((prev) => prev.filter((s) => s.id !== id));
      slotRefs.current.delete(id);
      setSlotStates((prev) => {
        const newStates = { ...prev };
        delete newStates[id];
        return newStates;
      });
    },
    []
  );

  const handleFilesLoaded = useCallback(
    (files: { content: string; fileName: string }[]) => {
      if (files.length === 0) return;

      const items = files.map((f) => ({
        cookies: f.content,
        fileName: f.fileName,
        slotId: "",
      }));

      const emptySlots = slots.filter(
        (s) => !s.cookies.trim() && !slotStates[s.id]?.loading
      );

      const filled: string[] = [];
      const queueItems: { cookies: string; fileName: string; slotId: string }[] = [];

      items.forEach((item) => {
        const emptySlot = emptySlots.find((s) => !filled.includes(s.id));
        if (emptySlot) {
          updateSlot(emptySlot.id, item.cookies);
          filled.push(emptySlot.id);
          setImportedFileName(item.fileName);
        } else if (slots.length + queueItems.length < MAX_SLOTS) {
          const newSlotId = generateId();
          setSlots((prev) => [...prev, { id: newSlotId, cookies: item.cookies }]);
          queueItems.push({ ...item, slotId: newSlotId });
        } else {
          queueItems.push({ ...item, slotId: "" });
        }
      });

      if (queueItems.length > 0) {
        addToQueue(queueItems);
      }
    },
    [slots, slotStates, updateSlot, addToQueue]
  );

  const handleConvert = useCallback(
    (slotId: string) => {
      const slot = slots.find((s) => s.id === slotId);
      if (!slot || !slot.cookies.trim()) return;

      const queueItem = queue.find(
        (q) => q.slotId === slotId && q.status === "pending"
      );
      if (queueItem) {
        const ref = slotRefs.current.get(slotId);
        if (ref) {
          ref.triggerConvert();
        }
        return;
      }

      const isInQueue = queue.some(
        (q) => q.slotId === slotId && q.status !== "done" && q.status !== "failed"
      );
      if (isInQueue) return;

      updateSlotState(slotId, { loading: true, result: null, error: null, pendingWarning: undefined, pendingCookies: undefined });
      convertFn(slot.cookies, slotId).then((result) => {
        if (result.confirmRequired && result.warning) {
          updateSlotState(slotId, {
            loading: false,
            result: { ok: true, warning: result.warning, confirmRequired: true },
            error: null,
            pendingWarning: result.warning,
            pendingCookies: slot.cookies,
          });
        } else {
          updateSlotState(slotId, {
            loading: false,
            result,
            error: result.error || null,
          });
        }
      });
    }, [slots, queue, updateSlotState, convertFn]);

  const handleForceConvert = useCallback(
    (slotId: string) => {
      const slot = slots.find((s) => s.id === slotId);
      if (!slot || !slot.cookies.trim()) return;

      updateSlotState(slotId, { loading: true, result: null, error: null, pendingWarning: undefined, pendingCookies: undefined });
      convertCookies(slot.cookies, true).then((result) => {
        updateSlotState(slotId, {
          loading: false,
          result: result.ok ? { ...result, confirmRequired: false } : result,
          error: result.error || null,
        });
      });
    },
    [slots, updateSlotState]
  );

  const handleBatchConvert = useCallback(() => {
    if (queue.length > 0) {
      startProcessing();
      return;
    }

    const slotsToConvert = slots.filter(
      (s) =>
        s.cookies.trim() &&
        !slotStates[s.id]?.loading &&
        !slotStates[s.id]?.result?.ok
    );

    if (slotsToConvert.length === 0) return;

    slotsToConvert.forEach((slot) => {
      handleConvert(slot.id);
    });
  }, [slots, queue, slotStates, handleConvert, startProcessing]);

  const handlePauseResume = useCallback(() => {
    if (isPaused) {
      resumeProcessing();
    } else {
      pauseProcessing();
    }
  }, [isPaused, pauseProcessing, resumeProcessing]);

  const getQueuePositionForSlot = useCallback(
    (slotId: string): number | undefined => {
      const pendingItems = queue.filter((q) => q.status === "pending");
      const index = pendingItems.findIndex((q) => q.slotId === slotId);
      return index >= 0 ? index + 1 : undefined;
    },
    [queue]
  );

  const getSlotQueueStatus = useCallback(
    (slotId: string) => {
      const item = queue.find((q) => q.slotId === slotId);
      return item?.status;
    },
    [queue]
  );

  const totalSlots = slots.length;
  const totalQueueItems = queue.length;

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 sm:p-8">
      <PixelBackground />

      <div className="relative z-10 w-full max-w-lg animate-fade-in">
        <div className="pixel-border-static bg-mc-obsidian/80 backdrop-blur-md p-6 sm:p-8">
          <header className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 mb-4 bg-mc-green-dark/60 border-2 border-mc-green/40 relative">
              <div className="absolute inset-0 bg-mc-green/10 animate-pulse" />
              <svg
                viewBox="0 0 24 24"
                className="w-8 h-8 relative z-10"
                fill="none"
                stroke="#C8A45C"
                strokeWidth="2"
              >
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
              </svg>
            </div>
            <div className="flex items-center justify-center gap-3 mb-2">
              <h1 className="font-pixel text-lg sm:text-xl text-mc-gold tracking-wider">
                Cookie to Token
              </h1>
              <span
                className="relative group/beta cursor-help"
                title="并发功能处于测试阶段，可能存在不稳定性"
              >
                <span className="font-pixel text-[8px] text-mc-gold/80 px-2 py-0.5 bg-mc-gold/10 border border-mc-gold/30 animate-pixel-pulse">
                  测试版
                </span>
                <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 hidden group-hover/beta:block font-mono text-[10px] text-mc-gold/70 bg-mc-obsidian border border-mc-gold/30 px-2 py-1 whitespace-nowrap">
                  并发功能处于测试阶段，可能存在不稳定性
                </span>
              </span>
            </div>
            <p className="text-mc-stone text-sm">
              将 Microsoft Cookie 转换为 Minecraft Access Token
            </p>
            <div className="mt-4 h-px bg-gradient-to-r from-transparent via-mc-green/40 to-transparent" />
          </header>

          <div className="flex items-center justify-between mb-4">
            <div className="flex-1 min-w-0">
              {importedFileName && (
                <span className="font-mono text-[10px] text-mc-gold/60 truncate block">
                  已导入: {importedFileName}
                </span>
              )}
            </div>
            <MultiFileImportButton
              onFilesLoaded={handleFilesLoaded}
              disabled={isProcessing}
            />
          </div>

          {totalQueueItems > 0 && (
            <QueueStatusBar
              queueCount={queueCount}
              isProcessing={isProcessing}
              cooldownRemaining={cooldownRemaining}
              requestCount={requestCount}
              limit={limit}
              onPauseResume={handlePauseResume}
              onClear={clearQueue}
              isPaused={isPaused}
              processedCount={processedCount}
              failedCount={failedCount}
            />
          )}

          <main className="flex flex-col gap-4">
            {slots.map((slot, i) => (
              <CookieSlotCard
                key={slot.id}
                ref={setSlotRef(slot.id)}
                index={i + 1}
                cookies={slot.cookies}
                onCookiesChange={(v) => updateSlot(slot.id, v)}
                onRemove={() => removeSlot(slot.id)}
                onConvert={() => handleConvert(slot.id)}
                onForceConvert={() => handleForceConvert(slot.id)}
                canRemove={slots.length > 1}
                loading={slotStates[slot.id]?.loading || false}
                result={slotStates[slot.id]?.result || null}
                error={slotStates[slot.id]?.error || null}
                queuePosition={getQueuePositionForSlot(slot.id)}
                queueStatus={getSlotQueueStatus(slot.id)}
                warning={slotStates[slot.id]?.pendingWarning}
                confirmRequired={slotStates[slot.id]?.result?.confirmRequired}
              />
            ))}
          </main>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={addSlot}
                disabled={totalSlots >= MAX_SLOTS || isProcessing}
                className="flex-1 py-2 font-pixel text-[10px] uppercase tracking-wider text-mc-stone bg-mc-stone-dark/30 border-2 border-dashed border-mc-stone-dark/50 transition-all duration-200 hover:text-mc-gold hover:border-mc-gold/40 hover:bg-mc-stone-dark/50 disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:text-mc-stone disabled:hover:border-mc-stone-dark/50 disabled:hover:bg-mc-stone-dark/30"
              >
                <span className="flex items-center justify-center gap-1.5">
                  <svg
                    viewBox="0 0 12 12"
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M6 2v8M2 6h8" />
                  </svg>
                  添加账号
                </span>
              </button>
              <span className="font-mono text-[10px] text-mc-stone/50 whitespace-nowrap">
                {totalSlots}/{MAX_SLOTS}
              </span>
            </div>

            {totalSlots > 1 && (
              <BatchConvertButton
                onClick={handleBatchConvert}
                loading={isProcessing}
                total={totalSlots}
                limit={MAX_SLOTS}
                queueCount={totalQueueItems}
              />
            )}
          </div>

          <footer className="mt-6 pt-4 border-t border-mc-stone-dark/40">
            <div className="flex items-center justify-center gap-2 text-mc-stone/60 text-xs">
              <span>
                {totalSlots > 1 || totalQueueItems > 0
                  ? "单独点击转换或使用批量/队列转换"
                  : "粘贴 Cookie 后点击转换按钮"}
              </span>
            </div>
          </footer>
        </div>

        <div className="mt-4 text-center text-mc-stone/30 text-xs font-mono">
          v1.2.0
        </div>
      </div>
    </div>
  );
}