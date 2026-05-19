import { useState } from "react";
import CookieInput from "@/components/CookieInput";
import ConvertButton from "@/components/ConvertButton";
import ResultDisplay from "@/components/ResultDisplay";
import { useConvert } from "@/hooks/useConvert";

export default function Home() {
  const [cookies, setCookies] = useState("");
  const { result, loading, error, convert, reset } = useConvert();

  const handleConvert = () => {
    if (!cookies.trim()) return;
    reset();
    convert(cookies);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.ctrlKey) {
      handleConvert();
    }
  };

  return (
    <div className="page-container">
      <div className="content-wrapper">
        <header className="header">
          <div className="logo-container">
            <div className="logo-box">
              <div className="logo-bg"></div>
              <div className="logo-inner">
                <span className="logo-icon">🎮</span>
              </div>
            </div>
          </div>
          <h1 className="title">Cookie to Token</h1>
          <p className="subtitle">将 Microsoft Cookie 转换为 Minecraft Access Token</p>
        </header>

        <main className="main-content">
          <div onKeyDown={handleKeyDown}>
            <CookieInput
              value={cookies}
              onChange={setCookies}
              disabled={loading}
            />
          </div>

          <ConvertButton
            onClick={handleConvert}
            loading={loading}
            disabled={!cookies.trim()}
          />

          <ResultDisplay
            token={result?.ok ? result.token : null}
            error={error}
            step={result && !result.ok ? (result as { step: string }).step : null}
          />
        </main>

        <footer className="footer">
          <p className="footer-text">
            按 <kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">Enter</kbd> 快速转换
          </p>
        </footer>
      </div>

      <div className="version">v1.0.0</div>
    </div>
  );
}
