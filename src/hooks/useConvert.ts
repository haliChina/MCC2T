import { useState, useCallback } from "react";
import type { ConvertResult } from "@/types";

interface UseConvertReturn {
  result: ConvertResult | null;
  loading: boolean;
  error: string | null;
  convert: (cookies: string) => Promise<void>;
  reset: () => void;
}

export function useConvert(): UseConvertReturn {
  const [result, setResult] = useState<ConvertResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const convert = useCallback(async (cookies: string) => {
    if (!cookies.trim()) {
      setError("请输入 Cookie");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/cookie-to-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cookies }),
      });

      const data = await response.json();
      setResult(data);

      if (!data.ok) {
        setError(data.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "网络请求失败";
      setError(message);
      setResult({ ok: false, error: message, step: "unknown" });
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  return { result, loading, error, convert, reset };
}
