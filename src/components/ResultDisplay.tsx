import { useState } from "react";
import { Copy, Check, AlertCircle, CheckCircle } from "lucide-react";

interface ResultDisplayProps {
  token: string | null;
  error: string | null;
  step: string | null;
}

export default function ResultDisplay({ token, error, step }: ResultDisplayProps) {
  const [copied, setCopied] = useState(false);

  if (!token && !error) return null;

  const handleCopy = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error("复制失败");
    }
  };

  if (error) {
    return (
      <div className="pixel-card pixel-card-error animate-slide-up">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center bg-red-900/30 border border-red-800/40">
            <AlertCircle className="w-4 h-4 text-red-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-pixel text-xs text-red-400 mb-1.5">转换失败</h3>
            <p className="text-sm text-red-300/70 word-break break-words leading-relaxed">
              {error}
            </p>
            {step && step !== "unknown" && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 bg-mc-stone-dark/50 border border-mc-stone-dark/60">
                <span className="text-[10px] text-mc-stone/60 font-mono">步骤:</span>
                <span className="text-[10px] text-red-400/70 font-mono">{step}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pixel-card pixel-card-success animate-slide-up">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center bg-mc-green/20 border border-mc-green/30">
          <CheckCircle className="w-4 h-4 text-mc-green-light" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-pixel text-xs text-mc-gold mb-2">转换成功</h3>
          <div className="relative group/token">
            <div className="bg-mc-stone-dark/70 border border-mc-stone-dark/80 p-3 pr-10 font-mono text-xs text-mc-gold-light word-break break-all max-h-32 overflow-auto leading-relaxed">
              {token}
            </div>
            <button
              onClick={handleCopy}
              className="absolute top-1.5 right-1.5 w-8 h-8 flex items-center justify-center bg-mc-stone-dark border border-mc-stone-dark/80 transition-all duration-200 hover:bg-mc-green hover:border-mc-green-light"
              title="复制 Token"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-mc-green-light" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-mc-stone group-hover/token:text-white transition-colors" />
              )}
            </button>
          </div>
          {copied && (
            <div className="mt-2 flex items-center gap-1.5 animate-fade-in">
              <Check className="w-3 h-3 text-mc-green-light" />
              <span className="text-xs text-mc-green-light">已复制到剪贴板</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
