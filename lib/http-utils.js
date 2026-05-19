/**
 * HTTP 工具模块 - 基于原生 fetch API
 * 禁止使用 https.Agent / net.createConnection 等 TCP Socket 模块
 */

const REQUEST_TIMEOUT_MS = 5000;

class StepError extends Error {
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
async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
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
async function getWithRedirects(url, headers = {}, maxRedirects = 5) {
  let currentUrl = url;

  for (let i = 0; i <= maxRedirects; i++) {
    const resp = await fetchWithTimeout(currentUrl, {
      method: 'GET',
      headers,
      redirect: 'manual',  // 手动处理重定向以保留 Cookie
    });

    const status = resp.status;

    // 3xx 重定向
    if (status >= 300 && status < 400) {
      const location = resp.headers.get('location');
      if (!location) {
        throw new Error('重定向缺少 Location 头');
      }
      // 处理相对路径
      currentUrl = new URL(location, currentUrl).href;
      continue;
    }

    // 非重定向，返回最终 URL 和响应
    return { finalUrl: currentUrl, response: resp };
  }

  throw new Error(`超过最大重定向次数 (${maxRedirects})`);
}

/**
 * POST JSON 请求
 */
async function postJson(url, body, extraHeaders = {}) {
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
async function postForm(url, params) {
  const body = new URLSearchParams(params).toString();
  const resp = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  return resp;
}

module.exports = { StepError, fetchWithTimeout, getWithRedirects, postJson, postForm };
