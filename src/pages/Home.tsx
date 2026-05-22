import { useState } from "react";
import CookieInput from "@/components/CookieInput";
import ConvertButton from "@/components/ConvertButton";
import ResultDisplay from "@/components/ResultDisplay";
import PixelBackground from "@/components/PixelBackground";
import FileImportButton from "@/components/FileImportButton";
import { useConvert } from "@/hooks/useConvert";

export default function Home() {
  const [cookies, setCookies] = useState("");
  const [importedFileName, setImportedFileName] = useState("");
  const { result, loading, error, convert, reset } = useConvert();

  const handleConvert = () => {
    if (!cookies.trim()) return;
    reset();
    convert(cookies);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.ctrlKey) {
      handleConvert();
    }
  };

  const handleFileImport = (content: string, fileName: string) => {
    setCookies(content);
    setImportedFileName(fileName);
  };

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
            <h1 className="font-pixel text-lg sm:text-xl text-mc-gold tracking-wider mb-2">
              Cookie to Token
            </h1>
            <p className="text-mc-stone text-sm">
              将 Microsoft Cookie 转换为 Minecraft Access Token
            </p>
            <div className="mt-4 h-px bg-gradient-to-r from-transparent via-mc-green/40 to-transparent" />
          </header>

          <div className="flex items-center justify-between mb-1">
            <div className="flex-1 min-w-0">
              {importedFileName && (
                <span className="font-mono text-[10px] text-mc-gold/60 truncate block">
                  已导入: {importedFileName}
                </span>
              )}
            </div>
            <FileImportButton
              onFileLoaded={handleFileImport}
              disabled={loading}
            />
          </div>

          <main className="flex flex-col gap-5" onKeyDown={handleKeyDown}>
            <CookieInput
              value={cookies}
              onChange={setCookies}
              disabled={loading}
            />

            <ConvertButton
              onClick={handleConvert}
              loading={loading}
              disabled={!cookies.trim()}
            />

            <ResultDisplay
              token={result?.ok ? result.token : null}
              error={error}
              step={result && !result.ok ? (result as { step: string }).step : null}
            />
          </main>

          <footer className="mt-6 pt-4 border-t border-mc-stone-dark/40">
            <div className="flex items-center justify-center gap-2 text-mc-stone/60 text-xs">
              <span>按</span>
              <kbd className="px-1.5 py-0.5 bg-mc-stone-dark/50 border border-mc-stone-dark text-mc-gold/70 font-mono text-[10px]">
                Ctrl
              </kbd>
              <span>+</span>
              <kbd className="px-1.5 py-0.5 bg-mc-stone-dark/50 border border-mc-stone-dark text-mc-gold/70 font-mono text-[10px]">
                Enter
              </kbd>
              <span>快速转换</span>
            </div>
          </footer>
        </div>

        <div className="mt-4 text-center text-mc-stone/30 text-xs font-mono">
          v1.0.0
        </div>
      </div>
    </div>
  );
}
