import { forwardRef } from "react";

interface CookieInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const CookieInput = forwardRef<HTMLTextAreaElement, CookieInputProps>(
  ({ value, onChange, disabled }, ref) => {
    return (
      <div>
        <label className="form-label">
          <span className="form-label-icon">🔑</span>
          Cookie
          <span className="form-label-required">*</span>
        </label>
        <div style={{ position: "relative" }}>
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder={`粘贴 Microsoft 账号 Cookie...

支持格式:
• Netscape 格式 (wget/curl 导出)
• name=value 格式 (每行一个)
• 完整 Cookie 字符串`}
            className="form-input"
            spellCheck={false}
          />
          {value && !disabled && (
            <button
              onClick={() => onChange("")}
              style={{
                position: "absolute",
                top: "0.75rem",
                right: "0.75rem",
                background: "rgba(74, 74, 74, 0.5)",
                border: "none",
                color: "#9ca3af",
                cursor: "pointer",
                fontSize: "0.875rem",
                padding: "0.25rem 0.5rem",
                borderRadius: "0.25rem",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(45, 90, 39, 0.3)";
                e.currentTarget.style.color = "#C8A45C";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(74, 74, 74, 0.5)";
                e.currentTarget.style.color = "#9ca3af";
              }}
              title="清空"
            >
              ✕
            </button>
          )}
        </div>
        <p className="form-hint">
          <span>ℹ️</span>
          从您已登录的 Microsoft 账号浏览器中获取 Cookie
        </p>
      </div>
    );
  }
);

CookieInput.displayName = "CookieInput";

export default CookieInput;
