import { forwardRef, useImperativeHandle, useState } from "react";
import { Loader2, Copy, Check, AlertCircle, CheckCircle, X, AlertTriangle } from "lucide-react";

interface ConvertResult {
  ok: boolean;
  token?: string;
  error?: string;
  step?: string;
  warning?: string;
  confirmRequired?: boolean;
}

export interface CookieSlotCardHandle {
  triggerConvert: () => void;
}

interface CookieSlotCardProps {
  index: number;
  cookies: string;
  onCookiesChange: (value: string) => void;
  onRemove: () => void;
  onConvert: () => void;
  onForceConvert: () => void;
  canRemove: boolean;
  loading: boolean;
  result: ConvertResult | null;
  error: string | null;
  queuePosition?: number;
  queueStatus?: "pending" | "processing" | "done" | "failed";
  warning?: string;
  confirmRequired?: boolean;
}

const CookieSlotCard = forwardRef<CookieSlotCardHandle, CookieSlotCardProps>(
  (
    {
      index,
      cookies,
      onCookiesChange,
      onRemove,
      onConvert,
      onForceConvert,
      canRemove,
      loading,
      result,
      error,
      queuePosition,
      queueStatus,
      warning,
      confirmRequired,
    },
    ref
  ) => {
    const [copied, setCopied] = useState(false);

    const handleConvert = () => {
      if (!cookies.trim()) return;
      onConvert();
    };

    useImperativeHandle(ref, () => ({
      triggerConvert: handleConvert,
    }), [cookies, onConvert]);

    const handleCopy = async () => {
      if (!result?.ok || !result.token) return;
      try {
        await navigator.clipboard.writeText(result.token);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        console.error("复制失败");
      }
    };

    const getStatusLabel = () => {
      if (queueStatus === "processing") {
        return (
          <span className="flex items-center gap-1.5">
            <Loader2 className="w-3 h-3 animate-spin text-mc-gold/60" />
            <span className="font-pixel text-[10px] text-mc-gold/60 animate-pulse">
              转换中...
            </span>
          </span>
        );
      }
      if (queueStatus === "pending" && queuePosition !== undefined) {
        return (
          <span className="font-pixel text-[10px] text-mc-gold/40">
            队列 #{queuePosition}
          </span>
        );
      }
      if (loading) {
        return <Loader2 className="w-3 h-3 animate-spin text-mc-gold/60" />;
      }
      return null;
    };

    const statusLabel = getStatusLabel();

    return (
      <div className="pixel-border-static bg-mc-obsidian/60 backdrop-blur-sm p-4 animate-slide-up">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[10px] text-mc-gold tracking-wider">
              账号 #{index}
            </span>
            {statusLabel}
          </div>
          {canRemove && (
            <button
              onClick={onRemove}
              disabled={loading}
              className="w-6 h-6 flex items-center justify-center bg-mc-stone-dark/60 border border-mc-stone-dark text-mc-stone hover:text-red-400 hover:border-red-800/40 transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
              title="移除账号"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <textarea
          value={cookies}
          onChange={(e) => onCookiesChange(e.target.value)}
          disabled={loading}
          placeholder={`粘贴账号 #${index} 的 Cookie...`}
          className="w-full p-3 bg-mc-stone-dark/60 text-white font-mono text-xs border-2 border-mc-stone-dark/60 transition-all duration-300 resize-none h-32 placeholder:text-mc-stone/40 focus:outline-none focus:border-mc-green/60 disabled:opacity-50 disabled:cursor-not-allowed"
          spellCheck={false}
        />

        <div className="mt-3 flex items-start gap-3">
          <div className="flex-shrink-0 flex flex-col gap-2">
            <button
              onClick={handleConvert}
              disabled={loading || !cookies.trim() || confirmRequired}
              className="px-3 py-1.5 font-pixel text-[9px] uppercase tracking-wider text-white bg-mc-green border-b-[3px] border-r-[3px] border-b-mc-green-dark border-r-mc-green-dark transition-all duration-150 hover:bg-mc-green-light active:border-b-0 active:border-r-0 active:mt-[1px] active:ml-[1px] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-mc-green disabled:active:mt-0 disabled:active:ml-0 disabled:active:border-b-[3px] disabled:active:border-r-[3px]"
            >
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  转换中
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <svg
                    viewBox="0 0 16 16"
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 2L2 9h5l-1 5 7-8H7l1-4z" />
                  </svg>
                  转换
                </span>
              )}
            </button>
            {confirmRequired && warning && (
              <button
                onClick={onForceConvert}
                disabled={loading}
                className="px-3 py-1.5 font-pixel text-[9px] uppercase tracking-wider text-white bg-yellow-600 border-b-[3px] border-r-[3px] border-b-yellow-800 border-r-yellow-800 transition-all duration-150 hover:bg-yellow-500 active:border-b-0 active:border-r-0 active:mt-[1px] active:ml-[1px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  仍要转换
                </span>
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0">
            {confirmRequired && warning && (
              <div className="flex items-start gap-1.5 mb-2 p-2 bg-yellow-600/20 border border-yellow-600/40 rounded">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-yellow-400" />
                <p className="text-xs text-yellow-200 break-words">
                  {warning}
                </p>
              </div>
            )}
            {result && result.ok && result.token && (
              <div className="flex items-start gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-mc-green-light" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-pixel text-[9px] text-mc-gold">成功</span>
                    <button
                      onClick={handleCopy}
                      className="w-5 h-5 flex items-center justify-center bg-mc-stone-dark/60 border border-mc-stone-dark/60 hover:bg-mc-green hover:border-mc-green-light transition-all duration-200"
                      title="复制"
                    >
                      {copied ? (
                        <Check className="w-2.5 h-2.5 text-mc-green-light" />
                      ) : (
                        <Copy className="w-2.5 h-2.5 text-mc-stone" />
                      )}
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-mc-gold-light break-all leading-relaxed max-h-12 overflow-auto">
                    {result.token}
                  </div>
                </div>
              </div>
            )}
            {error && (
              <div className="flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-red-400" />
                <div className="flex-1 min-w-0">
                  <span className="font-pixel text-[9px] text-red-400">失败</span>
                  <p className="mt-0.5 text-xs text-red-300/70 break-words">
                    {error}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

CookieSlotCard.displayName = "CookieSlotCard";

export default CookieSlotCard;