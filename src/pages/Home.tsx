import { useState, useRef, useCallback } from "react";
import PixelBackground from "@/components/PixelBackground";
import FileImportButton from "@/components/FileImportButton";
import CookieSlotCard, { CookieSlotCardHandle } from "@/components/CookieSlotCard";
import BatchConvertButton from "@/components/BatchConvertButton";

const MAX_SLOTS = 5;

interface SlotEntry {
  id: string;
  cookies: string;
}

let nextId = 1;
function generateId(): string {
  return `slot-${nextId++}-${Date.now()}`;
}

export default function Home() {
  const [slots, setSlots] = useState<SlotEntry[]>([
    { id: generateId(), cookies: "" },
  ]);
  const [importedFileName, setImportedFileName] = useState("");
  const [batchLoading, setBatchLoading] = useState(false);

  const slotRefs = useRef<Map<string, CookieSlotCardHandle>>(new Map());

  const setSlotRef = useCallback((id: string) => (ref: CookieSlotCardHandle | null) => {
    if (ref) {
      slotRefs.current.set(id, ref);
    } else {
      slotRefs.current.delete(id);
    }
  }, []);

  const updateSlot = useCallback((id: string, cookies: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, cookies } : s))
    );
  }, []);

  const addSlot = useCallback(() => {
    if (slots.length >= MAX_SLOTS) return;
    setSlots((prev) => [...prev, { id: generateId(), cookies: "" }]);
  }, [slots.length]);

  const removeSlot = useCallback((id: string) => {
    setSlots((prev) => prev.filter((s) => s.id !== id));
    slotRefs.current.delete(id);
  }, []);

  const handleFileImport = useCallback((content: string, fileName: string) => {
    setImportedFileName(fileName);
    setSlots((prev) => {
      const updated = [...prev];
      if (updated.length > 0) {
        updated[0] = { ...updated[0], cookies: content };
      }
      return updated;
    });
  }, []);

  const handleBatchConvert = useCallback(async () => {
    setBatchLoading(true);
    const promises: Promise<void>[] = [];
    slotRefs.current.forEach((ref) => {
      promises.push(ref.convert());
    });
    await Promise.allSettled(promises);
    setBatchLoading(false);
  }, []);

  const totalSlots = slots.length;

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
            <FileImportButton
              onFileLoaded={handleFileImport}
              disabled={batchLoading}
            />
          </div>

          <main className="flex flex-col gap-4">
            {slots.map((slot, i) => (
              <CookieSlotCard
                key={slot.id}
                ref={setSlotRef(slot.id)}
                index={i + 1}
                cookies={slot.cookies}
                onCookiesChange={(v) => updateSlot(slot.id, v)}
                onRemove={() => removeSlot(slot.id)}
                canRemove={slots.length > 1}
              />
            ))}
          </main>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={addSlot}
                disabled={totalSlots >= MAX_SLOTS || batchLoading}
                className="flex-1 py-2 font-pixel text-[10px] uppercase tracking-wider text-mc-stone bg-mc-stone-dark/30 border-2 border-dashed border-mc-stone-dark/50 transition-all duration-200 hover:text-mc-gold hover:border-mc-gold/40 hover:bg-mc-stone-dark/50 disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:text-mc-stone disabled:hover:border-mc-stone-dark/50 disabled:hover:bg-mc-stone-dark/30"
              >
                <span className="flex items-center justify-center gap-1.5">
                  <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2">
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
                loading={batchLoading}
                total={totalSlots}
                limit={MAX_SLOTS}
              />
            )}
          </div>

          <footer className="mt-6 pt-4 border-t border-mc-stone-dark/40">
            <div className="flex items-center justify-center gap-2 text-mc-stone/60 text-xs">
              <span>{totalSlots > 1 ? "单独点击各账号「转换」按钮或使用批量转换" : "粘贴 Cookie 后点击转换按钮"}</span>
            </div>
          </footer>
        </div>

        <div className="mt-4 text-center text-mc-stone/30 text-xs font-mono">
          v1.1.0
        </div>
      </div>
    </div>
  );
}