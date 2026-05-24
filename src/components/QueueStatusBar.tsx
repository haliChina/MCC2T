import { Loader2, Pause, Play, Trash2, AlertTriangle } from "lucide-react";

interface QueueStatusBarProps {
  queueCount: number;
  isProcessing: boolean;
  cooldownRemaining: number;
  requestCount: number;
  limit: number;
  onPauseResume: () => void;
  onClear: () => void;
  isPaused: boolean;
  processedCount: number;
  failedCount: number;
}

export default function QueueStatusBar({
  queueCount,
  isProcessing,
  cooldownRemaining,
  requestCount,
  limit,
  onPauseResume,
  onClear,
  isPaused,
  processedCount,
  failedCount,
}: QueueStatusBarProps) {
  const atLimit = requestCount >= limit;
  const nearLimit = requestCount >= limit - 5;

  const formatCooldown = (seconds: number) => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}m ${secs}s`;
    }
    return `${seconds}s`;
  };

  const progressPercent = (requestCount / limit) * 100;

  const getProgressColor = () => {
    if (atLimit) return "bg-red-500";
    if (nearLimit) return "bg-orange-500";
    if (requestCount >= limit / 2) return "bg-yellow-500";
    return "bg-mc-green";
  };

  return (
    <div
      className={`pixel-border-static p-3 mb-4 animate-slide-up ${
        nearLimit || cooldownRemaining > 0
          ? "bg-red-900/20"
          : "bg-mc-stone-dark/40"
      }`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {isProcessing && !isPaused ? (
                <Loader2 className="w-4 h-4 animate-spin text-mc-gold/60" />
              ) : cooldownRemaining > 0 ? (
                <AlertTriangle className="w-4 h-4 text-red-400 animate-pixel-pulse" />
              ) : (
                <svg
                  viewBox="0 0 16 16"
                  className="w-4 h-4 text-mc-gold/60"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="2" y="4" width="12" height="10" rx="1" />
                  <path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1" />
                  <path d="M5 8h6M5 11h4" />
                </svg>
              )}

              <span className="font-pixel text-[10px] text-mc-gold tracking-wider">
                {cooldownRemaining > 0
                  ? `冷却中: ${formatCooldown(cooldownRemaining)}`
                  : isProcessing && !isPaused
                  ? "转换中..."
                  : queueCount > 0
                  ? `队列: ${queueCount} 条待处理`
                  : processedCount > 0
                  ? `完成 ${processedCount} / ${processedCount + failedCount}`
                  : "队列为空"}
              </span>
            </div>

            {failedCount > 0 && (
              <span className="font-mono text-[10px] text-red-400/70">
                ({failedCount} 失败)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onPauseResume}
              disabled={!isProcessing && queueCount === 0}
              className="w-7 h-7 flex items-center justify-center bg-mc-stone-dark/60 border border-mc-stone-dark/80 text-mc-stone hover:text-mc-gold hover:border-mc-gold/40 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title={isPaused ? "继续" : "暂停"}
            >
              {isPaused ? (
                <Play className="w-3 h-3" />
              ) : (
                <Pause className="w-3 h-3" />
              )}
            </button>

            <button
              onClick={onClear}
              disabled={queueCount === 0 && !isProcessing}
              className="w-7 h-7 flex items-center justify-center bg-mc-stone-dark/60 border border-mc-stone-dark/80 text-mc-stone hover:text-red-400 hover:border-red-800/40 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="清空队列"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-mc-stone-dark/60 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${getProgressColor()}`}
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
          <span
            className={`font-mono text-[10px] whitespace-nowrap ${
              nearLimit || atLimit ? "text-red-400" : "text-mc-stone/50"
            }`}
          >
            {requestCount}/{limit}
          </span>
        </div>

        {cooldownRemaining > 0 && (
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-red-400" />
            <span className="font-mono text-[10px] text-red-400/70">
              请求已达上限，请等待冷却结束后继续
            </span>
          </div>
        )}
      </div>
    </div>
  );
}