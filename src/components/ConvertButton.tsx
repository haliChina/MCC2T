import { Loader2 } from "lucide-react";

interface ConvertButtonProps {
  onClick: () => void;
  loading: boolean;
  disabled?: boolean;
}

export default function ConvertButton({
  onClick,
  loading,
  disabled,
}: ConvertButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className="relative w-full py-3 px-6 font-pixel text-xs uppercase tracking-widest text-white bg-mc-green border-b-4 border-r-4 border-b-mc-green-dark border-r-mc-green-dark transition-all duration-150 hover:bg-mc-green-light hover:shadow-glow-green active:border-b-0 active:border-r-0 active:mt-1 active:ml-1 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-mc-green disabled:hover:shadow-none disabled:active:mt-0 disabled:active:ml-0 disabled:active:border-b-4 disabled:active:border-r-4 overflow-hidden group"
    >
      {!disabled && !loading && (
        <div className="absolute inset-0 bg-shimmer-gradient bg-[length:200%_100%] animate-shimmer opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      )}
      <span className="relative flex items-center justify-center gap-3">
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>转换中...</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span>转换为 Token</span>
          </>
        )}
      </span>
    </button>
  );
}
