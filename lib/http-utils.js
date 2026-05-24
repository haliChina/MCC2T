/**
 * HTTP 工具模块 - 基于原生 fetch API
 * 禁止使用 https.Agent / net.createConnection 等 TCP Socket 模块
 */

const REQUEST_TIMEOUT_MS = 5000;

const BROWSER_HEADERS = {
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
  'Connection': 'keep-alive',
};

const HEADER_VALUE_FORBIDDEN = /[\r\n\u0000-\u0008\u000b\u000c\u000e-\u001f]/g;

export function sanitizeHeaderValue(value) {
  if (typeof value !== 'string') return value;
  return value.replace(HEADER_VALUE_FORBIDDEN, ' ').replace(/ {2,}/g, ' ').trim();
}

function sanitizeHeaders(headers) {
  if (!headers) return headers;
  const cleaned = {};
  for (const [key, value] of Object.entries(headers)) {
    cleaned[key] = sanitizeHeaderValue(value);
  }
  return cleaned;
}

export function buildBrowserHeaders(userAgent) {
  return {
    'User-Agent': userAgent,
    ...BROWSER_HEADERS,
  };
}

export class StepError extends Error {
  constructor(message, step, cause) {
    super(message);
    this.name = 'StepError';
    this.step = step;
    this.cause = cause;
  }
}

/**
 * 带超时的 fetch 封装
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const sanitizedOptions = {
    ...options,
    headers: sanitizeHeaders(options.headers),
    signal: controller.signal,
  };

  try {
    const resp = await fetch(url, sanitizedOptions);
    return resp;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`请求超时 (${timeoutMs}ms): ${url}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * GET 请求，手动跟随重定向（最多 maxRedirects 次）
 * 每次重定向携带 Cookie 头
 */
export async function getWithRedirects(url, headers = {}, maxRedirects = 5, userAgent = null) {
  let currentUrl = url;
  for (let i = 0; i <= maxRedirects; i++) {
    const requestHeaders = userAgent ? buildBrowserHeaders(userAgent) : headers;
    const mergedHeaders = userAgent ? { ...requestHeaders, ...headers } : headers;
    const resp = await fetchWithTimeout(currentUrl, {
      method: 'GET',
      headers: mergedHeaders,
      redirect: 'manual',
    });

    const status = resp.status;

    if (status >= 300 && status < 400) {
      const location = resp.headers.get('location');
      if (!location) {
        throw new Error('重定向缺少 Location 头');
      }
      currentUrl = new URL(location, currentUrl).href;
      continue;
    }

    return { finalUrl: currentUrl, response: resp };
  }

  throw new Error(`超过最大重定向次数 (${maxRedirects})`);
}

/**
 * POST JSON 请求
 */
export async function postJson(url, body, extraHeaders = {}) {
  const resp = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
  return resp;
}

/**
 * POST form-urlencoded 请求
 */
export async function postForm(url, params, userAgent = null) {
  const body = new URLSearchParams(params).toString();
  const headers = userAgent ? buildBrowserHeaders(userAgent) : {
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  if (userAgent) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
  }
  const resp = await fetchWithTimeout(url, {
    method: 'POST',
    headers,
    body,
  });
  return resp;
}
