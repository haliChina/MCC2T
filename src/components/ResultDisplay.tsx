import { useState } from "react";
import { Copy, Check, AlertCircle, CheckCircle, Wand2 } from "lucide-react";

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
      <div className="result-card result-card-error" style={{ marginTop: "1.5rem" }}>
        <div className="result-header">
          <h2 className="result-title">
            <Wand2 style={{ width: "1.25rem", height: "1.25rem" }} className="result-title-icon" />
            处理结果
          </h2>
          <span className="badge badge-fail">
            <span style={{ fontSize: "0.625rem" }}>✕</span>
            提取失败
          </span>
        </div>
        <div className="result-row">
          <AlertCircle className="result-icon" style={{ width: "1.5rem", height: "1.5rem", color: "#f87171" }} />
          <div className="result-content">
            <h3 className="result-label result-label-error">转换失败</h3>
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
    <div className="result-card result-card-success" style={{ marginTop: "1.5rem" }}>
      <div className="result-header">
        <h2 className="result-title">
          <Wand2 style={{ width: "1.25rem", height: "1.25rem" }} className="result-title-icon" />
          处理结果
        </h2>
        <span className="badge badge-ok">
          <Check style={{ width: "0.75rem", height: "0.75rem" }} />
          提取成功
        </span>
      </div>
      <div className="result-row">
        <CheckCircle className="result-icon" style={{ width: "1.5rem", height: "1.5rem", color: "#4ade80" }} />
        <div className="result-content">
          <h3 className="result-label result-label-success">Access Token</h3>
          <div className="token-box">
            <div className="token-content">{token}</div>
            <div className="token-actions">
              <button
                onClick={handleCopy}
                className={`token-action-btn ${copied ? "token-action-btn-copied" : "token-action-btn-copy"}`}
              >
                {copied ? (
                  <>
                    <Check style={{ width: "0.875rem", height: "0.875rem" }} />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy style={{ width: "0.875rem", height: "0.875rem" }} />
                    复制
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
