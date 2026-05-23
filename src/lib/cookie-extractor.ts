export function extractCoreCookie(rawText: string): string | null {
  const lines = rawText.split(/\r?\n/);
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (trimmedLine.includes('__Host-MSAAUTHP')) {
      return trimmedLine;
    }
  }
  
  return null;
}

export function extractCoreCookieOrOriginal(rawText: string): string {
  const extracted = extractCoreCookie(rawText);
  return extracted !== null ? extracted : rawText.trim();
}
