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
      className="btn-primary"
      style={{ marginTop: "0.5rem" }}
    >
      <span className="btn-content">
        {loading ? (
          <>
            <span className="spinner" />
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
