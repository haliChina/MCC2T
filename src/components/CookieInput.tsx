import { forwardRef } from "react";

interface CookieInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const CookieInput = forwardRef<HTMLTextAreaElement, CookieInputProps>(
  ({ value, onChange, disabled }, ref) => {
    return (
      <div className="group relative">
        <div className="absolute -top-2.5 left-3 z-10 px-2 bg-mc-obsidian/90 border border-mc-green/30">
          <span className="font-pixel text-[10px] text-mc-gold tracking-wider">
            Cookie
          </span>
        </div>
        <div className="relative transition-all duration-300 group-focus-within:shadow-glow-green">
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
            className="w-full p-4 bg-mc-stone-dark/60 text-white font-mono text-sm border-2 border-mc-stone-dark/80 transition-all duration-300 resize-none h-48 placeholder:text-mc-stone/40 focus:outline-none focus:border-mc-green/60 focus:bg-mc-stone-dark/80 disabled:opacity-50 disabled:cursor-not-allowed"
            spellCheck={false}
          />
          {value && (
            <button
              onClick={() => onChange("")}
              className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center bg-mc-stone-dark/80 border border-mc-stone-dark text-mc-stone hover:text-mc-gold hover:border-mc-gold/40 transition-colors duration-200"
              title="清空"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M1 1L9 9M9 1L1 9" />
              </svg>
            </button>
          )}
        </div>
        {value && (
          <div className="absolute bottom-2 right-2 text-[10px] text-mc-stone/40 font-mono">
            {value.length} chars
          </div>
        )}
      </div>
    );
  }
);

CookieInput.displayName = "CookieInput";

export default CookieInput;
