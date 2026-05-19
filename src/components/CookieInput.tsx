import { forwardRef } from "react";

interface CookieInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const CookieInput = forwardRef<HTMLTextAreaElement, CookieInputProps>(
  ({ value, onChange, disabled }, ref) => {
    return (
      <div className="cookie-input-wrapper">
        <div className="cookie-label">Cookie</div>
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
          className="pixel-input"
          spellCheck={false}
        />
        {value && (
          <button
            onClick={() => onChange("")}
            className="clear-btn"
            title="清空"
          >
            ✕
          </button>
        )}
      </div>
    );
  }
);

CookieInput.displayName = "CookieInput";

export default CookieInput;
