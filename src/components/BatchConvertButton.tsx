import { Loader2 } from "lucide-react";

interface BatchConvertButtonProps {
  onClick: () => void;
  loading: boolean;
  total: number;
  limit: number;
}

export default function BatchConvertButton({
  onClick,
  loading,
  total,
  limit,
}: BatchConvertButtonProps) {
  const atLimit = total >= limit;

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="relative w-full py-2.5 px-4 font-pixel text-[10px] uppercase tracking-wider text-mc-gold bg-mc-stone-dark/40 border-2 border-b-[3px] border-r-[3px] border-mc-gold/30 border-b-mc-gold-dark/40 border-r-mc-gold-dark/40 transition-all duration-150 hover:bg-mc-stone-dark hover:border-mc-gold/50 hover:border-b-mc-gold-dark/60 hover:border-r-mc-gold-dark/60 hover:shadow-glow-gold active:border-b-2 active:border-r-2 active:mt-[1px] active:ml-[1px] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-mc-stone-dark/40 disabled:hover:border-mc-gold/30 disabled:hover:shadow-none disabled:active:mt-0 disabled:active:ml-0 disabled:active:border-b-[3px] disabled:active:border-r-[3px] overflow-hidden group"
    >
      {!loading && (
        <div className="absolute inset-0 bg-shimmer-gradient bg-[length:200%_100%] animate-shimmer opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      )}
      <span className="relative flex items-center justify-center gap-2">
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>批量转换中...</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 4h4l1-2h2l1 2h4v8H2V4z" />
              <path d="M5 10l2 2 4-4" />
            </svg>
            <span>批量转换全部 ({total} 个账号)</span>
          </>
        )}
      </span>
      {atLimit && !loading && (
        <span className="absolute -top-1.5 -right-1.5 font-pixel text-[7px] text-mc-gold px-1 py-0.5 bg-mc-obsidian border border-mc-gold/40 animate-pixel-pulse">
          限额
        </span>
      )}
    </button>
  );
}