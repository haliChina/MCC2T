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
      <div className="pixel-card pixel-card-error">
        <div className="result-row">
          <AlertCircle className="result-icon" style={{ width: "1.5rem", height: "1.5rem", color: "#f87171" }} />
          <div className="result-content">
            <h3 className="result-title result-title-error">转换失败</h3>
            <p className="result-message result-message-error">{error}</p>
            {step && step !== "unknown" && (
              <p className="step-text">步骤: {step}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pixel-card pixel-card-success glow-green">
      <div className="result-row">
        <CheckCircle className="result-icon" style={{ width: "1.5rem", height: "1.5rem", color: "#3D7A37" }} />
        <div className="result-content">
          <h3 className="result-title result-title-success">转换成功</h3>
          <div className="token-box">
            <div className="token-content">{token}</div>
            <button onClick={handleCopy} className="copy-btn" title="复制 Token">
              {copied ? (
                <Check className="copy-icon-success" style={{ width: "1rem", height: "1rem" }} />
              ) : (
                <Copy className="copy-icon" style={{ width: "1rem", height: "1rem" }} />
              )}
            </button>
          </div>
          {copied && <p className="copied-text">✓ 已复制到剪贴板</p>}
        </div>
      </div>
    </div>
  );
}
