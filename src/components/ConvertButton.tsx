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
      className="pixel-btn"
    >
      <span className="btn-content">
        {loading ? (
          <>
            <Loader2 className="spin" style={{ width: "1.25rem", height: "1.25rem", animation: "spin 1s linear infinite" }} />
            <span>转换中...</span>
          </>
        ) : (
          <>
            <span style={{ fontSize: "1.125rem" }}>⚡</span>
            <span>转换为 Token</span>
          </>
        )}
      </span>
    </button>
  );
}
