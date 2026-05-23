/**
 * 核心转换逻辑 - Cookie → Minecraft Access Token
 * 完整 OAuth 链路：authorize → token → xbl → xsts → mc_login
 */

import { StepError, getWithRedirects, postForm, postJson } from './http-utils.js';
import crypto from 'crypto';

const cache = new Map();
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;

function getCacheKey(cookieStr) {
  const prefix = cookieStr.slice(0, 50);
  return crypto.createHash('sha256').update(prefix).digest('hex').slice(0, 16);
}

function getFromCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.token;
}

function setCache(key, token) {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
  cache.set(key, { token, expires: Date.now() + CACHE_TTL_MS });
}

export function parseCookies(raw) {
  try {
    if (!raw || typeof raw !== 'string') {
      throw new StepError('Cookie 字符串为空或格式错误', 'input');
    }

    const trimmed = raw.trim();
    const cookieMap = new Map();
    let warning = null;
    const nowInSeconds = Math.floor(Date.now() / 1000);
    const THREE_DAYS_IN_SECONDS = 3 * 24 * 60 * 60;

    const checkExpiryWarning = (expiryTimestamp) => {
      if (!expiryTimestamp) return null;
      if (expiryTimestamp <= nowInSeconds) {
        return '该 Cookie 已过期，请尝试重新导出（时间戳显示已失效）';
      }
      if ((expiryTimestamp - nowInSeconds) < THREE_DAYS_IN_SECONDS) {
        const remainingDays = Math.ceil((expiryTimestamp - nowInSeconds) / (24 * 60 * 60));
        return `该 Cookie 剩余寿命约 ${remainingDays} 天，可能即将过期`;
      }
      return null;
    };

    // 将输入按行切分，支持 CRLF / LF
    const lines = trimmed.split(/\r?\n/);

    // 首先尝试解析 Netscape 格式（以制表符分隔，至少 7 列）
    for (const rawLine of lines) {
      let line = rawLine.trim();
      if (!line) continue;
      if (/^#/i.test(line)) {
        // 注释行，可能包含 "Netscape" 标记
        if (/Netscape/i.test(line)) {
          // 标记当前为 Netscape 格式，但继续正则解析
        }
        continue;
      }

      // 过滤掉包含 "Disabled" 的行（不区分大小写）
      if (/disabled/i.test(line)) continue;

      const parts = line.split(/\t+/);
      if (parts.length >= 7) {
        const name = parts[5].trim().replace(/[\r\n\t]/g, '');
        const value = parts[6].trim().replace(/[\r\n\t]/g, '');
        const expiry = parseInt(parts[4], 10);

        if (name === '__Host-MSAAUTHP') {
          warning = checkExpiryWarning(expiry);
          // 只返回这一个关键 cookie，避免使用其他可能有问题的键值
          return { cookies: `${name}=${value}`, warning };
        }

        if (name) cookieMap.set(name, value);
      }
    }

    // 其次尝试逐行解析 name=value 的单行或多行格式（每行一个或多个以分号分隔）
    for (const rawLine of lines) {
      let line = rawLine.trim();
      if (!line) continue;
      if (/^#/i.test(line)) continue;
      if (/disabled/i.test(line)) continue;

      // 如果行里包含分号，先分割为若干段再处理
      const segments = line.split(/;+/);
      for (const seg of segments) {
        const s = seg.trim();
        if (!s) continue;
        const idx = s.indexOf('=');
        if (idx <= 0) continue;
        const name = s.slice(0, idx).trim().replace(/[\r\n\t]/g, '');
        const value = s.slice(idx + 1).trim().replace(/[\r\n\t]/g, '');

        if (name === '__Host-MSAAUTHP') {
          return { cookies: `${name}=${value}`, warning };
        }
        if (name) cookieMap.set(name, value);
      }
    }

    // 最后尝试将整个输入当作单行 cookie header（分号分隔）
    if (cookieMap.size === 0) {
      const segments = trimmed.split(/;+/);
      for (const seg of segments) {
        const s = seg.trim();
        if (!s) continue;
        if (/disabled/i.test(s)) continue;
        const idx = s.indexOf('=');
        if (idx <= 0) continue;
        const name = s.slice(0, idx).trim().replace(/[\r\n\t]/g, '');
        const value = s.slice(idx + 1).trim().replace(/[\r\n\t]/g, '');
        if (name === '__Host-MSAAUTHP') {
          return { cookies: `${name}=${value}`, warning };
        }
        if (name) cookieMap.set(name, value);
      }
    }

    if (cookieMap.size === 0) {
      throw new StepError('未能从输入中解析出任何有效的 Cookie 键值对，或输入全部被标记为 Disabled', 'input');
    }

    // 组装为单行标准 Cookie 头部（无换行、无制表符）
    const pairs = [];
    for (const [k, v] of cookieMap.entries()) {
      // 进一步清理任何潜在的控制字符或分号
      const key = k.replace(/[;\s\r\n\t]/g, '');
      const val = v.replace(/[\r\n\t]/g, '');
      pairs.push(`${key}=${val}`);
    }

    const cookieHeader = pairs.join('; ');
    return { cookies: cookieHeader, warning };
  } catch (err) {
    if (err instanceof StepError) throw err;
    throw new StepError(`解析 Cookie 失败: ${err.message || String(err)}`, 'input', err);
  }
}

const CLIENT_ID = '00000000402b5328';
const REDIRECT_URI = 'https://login.live.com/oauth20_desktop.srf';
const SCOPE = 'service::user.auth.xboxlive.com::MBI_SSL';

async function getAuthCode(cookieHeader, userAgent = null) {
  console.log('[Step 1] 获取 Authorization Code...');

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    scope: SCOPE,
    redirect_uri: REDIRECT_URI,
  });

  const url = `https://login.live.com/oauth20_authorize.srf?${params}`;

  let finalUrl;
  try {
    const result = await getWithRedirects(url, { Cookie: cookieHeader }, 5, userAgent);
    finalUrl = result.finalUrl;
  } catch (err) {
    throw new StepError(`授权请求失败: ${err.message}`, 'authorize', err);
  }

  const parsed = new URL(finalUrl);
  const code = parsed.searchParams.get('code');

  if (!code) {
    const error = parsed.searchParams.get('error');
    const errorDesc = parsed.searchParams.get('error_description');
    let msg;
    if (error) {
      msg = `授权失败: ${error} - ${errorDesc || '未知原因'}`;
    } else if (parsed.pathname.includes('oauth20_authorize')) {
      msg = 'Cookie 可能已过期，请尝试重新导出';
    } else {
      msg = '授权流程异常，Cookie 可能已过期';
    }
    throw new StepError(msg, 'authorize');
  }

  console.log('[Step 1] 成功获取 code');
  return code;
}

async function getMsToken(code, userAgent = null) {
  console.log('[Step 2] 用 code 换取 MS Access Token...');

  let resp;
  try {
    resp = await postForm('https://login.live.com/oauth20_token.srf', {
      client_id: CLIENT_ID,
      code,
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT_URI,
    }, userAgent);
  } catch (err) {
    throw new StepError(`Token 请求失败: ${err.message}`, 'token', err);
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    throw new StepError('Token 响应解析失败', 'token');
  }

  if (!data.access_token) {
    const msg = data.error_description || data.error || '未返回 access_token';
    throw new StepError(`获取 MS Token 失败: ${msg}`, 'token');
  }

  console.log('[Step 2] 成功获取 MS Access Token');
  return data.access_token;
}

async function xblAuth(msToken) {
  console.log('[Step 3] Xbox Live 认证...');

  let resp;
  try {
    resp = await postJson('https://user.auth.xboxlive.com/user/authenticate', {
      Properties: {
        AuthMethod: 'RPS',
        SiteName: 'user.auth.xboxlive.com',
        RpsTicket: msToken,
      },
      RelyingParty: 'http://auth.xboxlive.com',
      TokenType: 'JWT',
    });
  } catch (err) {
    throw new StepError(`XBL 认证请求失败: ${err.message}`, 'xbl', err);
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    throw new StepError('XBL 响应解析失败', 'xbl');
  }

  const xblToken = data.Token;
  const uhs = data.DisplayClaims?.xui?.[0]?.uhs;

  if (!xblToken || !uhs) {
    throw new StepError('XBL 认证返回数据不完整，缺少 Token 或 uhs', 'xbl');
  }

  console.log('[Step 3] 成功获取 XBL Token');
  return { xblToken, uhs };
}

async function xstsAuth(xblToken) {
  console.log('[Step 4] XSTS 授权...');

  let resp;
  try {
    resp = await postJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
      Properties: {
        SandboxId: 'RETAIL',
        UserTokens: [xblToken],
      },
      RelyingParty: 'rp://api.minecraftservices.com/',
      TokenType: 'JWT',
    });
  } catch (err) {
    throw new StepError(`XSTS 授权请求失败: ${err.message}`, 'xsts', err);
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    throw new StepError('XSTS 响应解析失败', 'xsts');
  }

  if (!data.Token) {
    const xerr = data.XErr;
    let msg = 'XSTS 授权失败';
    if (xerr === 2148916233) msg = 'Xbox 账号不存在，请先创建 Xbox 档案';
    else if (xerr === 2148916235) msg = '当前地区不支持 Xbox Live';
    else if (xerr === 2148916236 || xerr === 2148916237) msg = '账号需要成人验证（儿童账号限制）';
    else if (xerr === 2148916238) msg = '账号被封禁';
    else if (xerr) msg = `XSTS 错误码: ${xerr}`;

    throw new StepError(msg, 'xsts');
  }

  console.log('[Step 4] 成功获取 XSTS Token');
  return data.Token;
}

async function mcLogin(uhs, xstsToken) {
  console.log('[Step 5] Minecraft 登录...');

  let resp;
  try {
    resp = await postJson('https://api.minecraftservices.com/authentication/login_with_xbox', {
      identityToken: `XBL3.0 x=${uhs};${xstsToken}`,
    });
  } catch (err) {
    throw new StepError(`Minecraft 登录请求失败: ${err.message}`, 'mc_login', err);
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    throw new StepError('Minecraft 登录响应解析失败', 'mc_login');
  }

  if (!data.access_token) {
    throw new StepError('Minecraft 登录未返回 access_token', 'mc_login');
  }

  console.log('[Step 5] 成功获取 Minecraft Access Token');
  return data.access_token;
}

export async function cookiesToAccessToken(cookieString, userAgent = null) {
  const { cookies: cookieHeader, warning } = parseCookies(cookieString);

  const cacheKey = getCacheKey(cookieString);
  const cached = getFromCache(cacheKey);
  if (cached) {
    console.log('[缓存] 命中缓存，直接返回');
    return { token: cached, warning };
  }

  const code = await getAuthCode(cookieHeader, userAgent);
  const msToken = await getMsToken(code, userAgent);
  const { xblToken, uhs } = await xblAuth(msToken);
  const xstsToken = await xstsAuth(xblToken);
  const mcToken = await mcLogin(uhs, xstsToken);

  setCache(cacheKey, mcToken);

  return { token: mcToken, warning };
}

export { StepError };
