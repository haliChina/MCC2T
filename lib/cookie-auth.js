/**
 * 核心转换逻辑 - Cookie → Minecraft Access Token
 *
 * 双通道认证：
 *   PRIMARY:  SISU 直通（Rise 客户端方案）→ 收集所有 login.live.com Cookie，3 跳拿 XSTS
 *   FALLBACK: OAuth 标准链路 → authorize → token → xbl → xsts → mc_login
 */

import { StepError, getWithRedirects, postForm, postJson, sanitizeHeaderValue, fetchWithTimeout } from './http-utils.js';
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

function sanitizeCookieValue(value) {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(/\t+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeCookieName(name) {
  return name.replace(/[^a-zA-Z0-9_\-.]/g, '').trim();
}

function nowInSeconds() {
  return Math.floor(Date.now() / 1000);
}

/**
 * 解析 Netscape 格式 Cookie 文本
 *
 * 返回：
 *   - cookies:           __Host-MSAAUTHP 单条 Cookie（用于 OAuth 兜底）
 *   - loginLiveCookies:  全部 *.login.live.com 域 Cookie（用于 SISU 直通）
 *   - warning:           过期/即将过期警告
 */
export function parseCookies(raw) {
  try {
    if (!raw || typeof raw !== 'string') {
      throw new StepError('Cookie 字符串为空或格式错误', 'input');
    }

    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new StepError('Cookie 字符串为空', 'input');
    }

    const THREE_DAYS_IN_SECONDS = 3 * 24 * 60 * 60;

    const checkExpiryWarning = (expiryTimestamp) => {
      if (!expiryTimestamp) return null;
      const now = nowInSeconds();
      if (expiryTimestamp <= now) {
        return '该 Cookie 已过期，请尝试重新导出（时间戳显示已失效）';
      }
      if ((expiryTimestamp - now) < THREE_DAYS_IN_SECONDS) {
        const remainingDays = Math.ceil((expiryTimestamp - now) / (24 * 60 * 60));
        return `该 Cookie 剩余寿命约 ${remainingDays} 天，可能即将过期`;
      }
      return null;
    };

    const loginLiveMap = new Map();
    const allMap = new Map();
    let warning = null;
    let hostMsaauthpEntry = null;

    const lines = trimmed.split(/\r?\n/);

    function extractNetscapeEntries(line) {
      let parts = line.split(/\t+/);
      if (parts.length < 7) {
        parts = line.split(/\s{2,}/);
      }
      if (parts.length < 7) return null;

      const domain = parts[0].trim().toLowerCase();
      const rawName = parts[5].trim();
      const rawValue = parts[6].trim();
      const expiry = parseInt(parts[4], 10);

      const name = sanitizeCookieName(rawName);
      const value = sanitizeCookieValue(rawValue);
      if (!name || !value) return null;

      return { domain, name, value, expiry };
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^#/i.test(line)) continue;
      if (/disabled/i.test(line)) continue;

      const entry = extractNetscapeEntries(line);

      if (entry) {
        if (entry.name === '__Host-MSAAUTHP') {
          hostMsaauthpEntry = entry;
          warning = checkExpiryWarning(entry.expiry);
        }

        if (entry.domain.endsWith('login.live.com')) {
          if (!loginLiveMap.has(entry.name)) {
            loginLiveMap.set(entry.name, entry.value);
          }
        }

        if (entry.name && !allMap.has(entry.name)) {
          allMap.set(entry.name, entry.value);
        }
      } else {
        const segments = line.split(/;+/);
        for (const seg of segments) {
          const s = seg.trim();
          if (!s) continue;
          const idx = s.indexOf('=');
          if (idx <= 0) continue;

          const rawName = s.slice(0, idx).trim();
          const rawValue = s.slice(idx + 1).trim();
          const name = sanitizeCookieName(rawName);
          const value = sanitizeCookieValue(rawValue);
          if (!name || !value) continue;

          if (name === '__Host-MSAAUTHP' && !allMap.has(name)) {
            allMap.set(name, value);
            const domainKey = 'login.live.com';
            if (!loginLiveMap.has(name)) {
              loginLiveMap.set(name, value);
            }
          } else if (!allMap.has(name)) {
            allMap.set(name, value);
          }
        }
      }
    }

    // 第三轮兜底：整段文本当单行 Cookie header
    if (allMap.size === 0) {
      const segments = trimmed.split(/;+/);
      for (const seg of segments) {
        const s = seg.trim();
        if (!s) continue;
        if (/disabled/i.test(s)) continue;
        const idx = s.indexOf('=');
        if (idx <= 0) continue;
        const rawName = s.slice(0, idx).trim();
        const rawValue = s.slice(idx + 1).trim();
        const name = sanitizeCookieName(rawName);
        const value = sanitizeCookieValue(rawValue);
        if (!name || !value) continue;
        allMap.set(name, value);
      }
    }

    if (allMap.size === 0) {
      throw new StepError(
        '未能从输入中解析出任何有效的 Cookie 键值对，或输入全部被标记为 Disabled',
        'input'
      );
    }

    function mapToHeader(map) {
      const pairs = [];
      for (const [k, v] of map.entries()) {
        pairs.push(`${k}=${v}`);
      }
      return sanitizeHeaderValue(pairs.join('; '));
    }

    const cookies = hostMsaauthpEntry
      ? `${hostMsaauthpEntry.name}=${hostMsaauthpEntry.value}`
      : mapToHeader(allMap);

    const loginLiveCookies = loginLiveMap.size > 0
      ? mapToHeader(loginLiveMap)
      : null;

    return { cookies, loginLiveCookies, warning };
  } catch (err) {
    if (err instanceof StepError) throw err;
    throw new StepError(`解析 Cookie 失败: ${err.message || String(err)}`, 'input', err);
  }
}

// ==================== SISU 直通通道（Rise 客户端方案） ====================

const SISU_ENTRY = 'https://sisu.xboxlive.com/connect/XboxLive/' +
  '?state=login' +
  '&cobrandId=8058f65d-ce06-4c30-9559-473c9275a65d' +
  '&tid=896928775' +
  '&ru=https%3A%2F%2Fwww.minecraft.net%2Fen-us%2Flogin' +
  '&aid=1142970254';

async function authenticateViaSisu(loginLiveCookies, userAgent) {
  console.log('[SISU Step 1] 请求 SISU 入口...');

  try {
    const bro = userAgent
      ? {
          'User-Agent': userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        }
      : {};

    const resp1 = await fetchWithTimeout(SISU_ENTRY, {
      method: 'GET',
      headers: bro,
      redirect: 'manual',
    });

    const location1 = resp1.headers.get('location');
    if (!location1) {
      throw new StepError('SISU 入口未返回重定向地址', 'sisu');
    }

    console.log('[SISU Step 2] 跟随第一次重定向（携带 Cookie）...');

    const headers2 = {
      ...bro,
      'Cookie': loginLiveCookies,
    };
    const resp2 = await fetchWithTimeout(location1, {
      method: 'GET',
      headers: headers2,
      redirect: 'manual',
    });

    const location2 = resp2.headers.get('location');
    if (!location2) {
      throw new StepError('SISU 第一次 Cookie 重定向失败，Cookie 可能已过期', 'sisu');
    }

    console.log('[SISU Step 3] 跟随第二次重定向（携带 Cookie）...');

    const resp3 = await fetchWithTimeout(location2, {
      method: 'GET',
      headers: headers2,
      redirect: 'manual',
    });

    const location3 = resp3.headers.get('location');
    if (!location3) {
      throw new StepError('SISU 第二次 Cookie 重定向失败，Cookie 可能已过期', 'sisu');
    }

    const parsed = new URL(location3);
    const accessToken = parsed.searchParams.get('accessToken');
    if (!accessToken) {
      throw new StepError('SISU 重定向中未找到 accessToken 参数', 'sisu');
    }

    console.log('[SISU Step 4] 解码 accessToken 提取 XSTS...');

    const decoded = Buffer.from(accessToken, 'base64').toString('utf-8');

    const xstsMarker = '\"rp://api.minecraftservices.com/\",';
    const xstsIdx = decoded.indexOf(xstsMarker);
    if (xstsIdx === -1) {
      throw new StepError('accessToken 解码后未找到 XSTS 数据', 'sisu');
    }
    const xstsSection = decoded.slice(xstsIdx + xstsMarker.length);

    const tokenMatch = xstsSection.match(/\"Token\":\"([^\"]+)\"/);
    if (!tokenMatch) {
      throw new StepError('accessToken 解码后未找到 XSTS Token', 'sisu');
    }
    const xstsToken = tokenMatch[1];

    const uhsMatch = decoded.match(/\{\"DisplayClaims\":\{\"xui\":\[\{\"uhs\":\"([^\"]+)\"/);
    if (!uhsMatch) {
      throw new StepError('accessToken 解码后未找到 uhs', 'sisu');
    }
    const uhs = uhsMatch[1];

    console.log('[SISU Step 5] SISU 认证成功，登录 Minecraft...');

    const mcRes = await postJson('https://api.minecraftservices.com/authentication/login_with_xbox', {
      identityToken: `XBL3.0 x=${uhs};${xstsToken}`,
      ensureLegacyEnabled: true,
    });

    const mcData = await mcRes.json();

    if (!mcData.access_token) {
      const xerr = mcData.XErr;
      if (xerr) {
        let msg = 'XSTS 错误';
        if (xerr === 2148916233) msg = 'Xbox 账号不存在，请先创建 Xbox 档案';
        else if (xerr === 2148916235) msg = '当前地区不支持 Xbox Live';
        else if (xerr === 2148916236 || xerr === 2148916237) msg = '账号需要成人验证（儿童账号限制）';
        else if (xerr === 2148916238) msg = '账号被封禁';
        else msg = `XSTS 错误码: ${xerr}`;
        throw new StepError(msg, 'sisu_mc');
      }
      throw new StepError('Minecraft 登录未返回 access_token', 'sisu_mc');
    }

    return mcData.access_token;
  } catch (err) {
    if (err instanceof StepError) throw err;
    throw new StepError(`SISU 认证失败: ${err.message}`, 'sisu', err);
  }
}

// ==================== OAuth 标准通道（兜底方案） ====================

const CLIENT_ID = '00000000402b5328';
const REDIRECT_URI = 'https://login.live.com/oauth20_desktop.srf';
const SCOPE = 'service::user.auth.xboxlive.com::MBI_SSL';

async function getAuthCode(cookieHeader, userAgent = null) {
  console.log('[OAuth Step 1] 获取 Authorization Code...');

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
      msg = 'Cookie 可能已过期，请尝试重新导出（建议使用 Rise/SISU 兼容格式的 Cookie 文件）';
    } else {
      msg = '授权流程异常，Cookie 可能已过期';
    }
    throw new StepError(msg, 'authorize');
  }

  console.log('[OAuth Step 1] 成功获取 code');
  return code;
}

async function getMsToken(code, userAgent = null) {
  console.log('[OAuth Step 2] 用 code 换取 MS Access Token...');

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

  console.log('[OAuth Step 2] 成功获取 MS Access Token');
  return data.access_token;
}

async function xblAuth(msToken) {
  console.log('[OAuth Step 3] Xbox Live 认证...');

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

  console.log('[OAuth Step 3] 成功获取 XBL Token');
  return { xblToken, uhs };
}

async function xstsAuth(xblToken) {
  console.log('[OAuth Step 4] XSTS 授权...');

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

  console.log('[OAuth Step 4] 成功获取 XSTS Token');
  return data.Token;
}

async function mcLogin(uhs, xstsToken) {
  console.log('[OAuth Step 5] Minecraft 登录...');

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

  console.log('[OAuth Step 5] 成功获取 Minecraft Access Token');
  return data.access_token;
}

async function authenticateViaOAuth(cookieHeader, userAgent) {
  const code = await getAuthCode(cookieHeader, userAgent);
  const msToken = await getMsToken(code, userAgent);
  const { xblToken, uhs } = await xblAuth(msToken);
  const xstsToken = await xstsAuth(xblToken);
  return mcLogin(uhs, xstsToken);
}

// ==================== 主入口 ====================

export async function cookiesToAccessToken(cookieString, userAgent = null) {
  const { cookies, loginLiveCookies, warning } = parseCookies(cookieString);

  const cacheKey = getCacheKey(cookieString);
  const cached = getFromCache(cacheKey);
  if (cached) {
    console.log('[缓存] 命中缓存，直接返回');
    return { token: cached, warning };
  }

  let route = 'none';
  let mcToken = null;

  if (loginLiveCookies) {
    try {
      console.log('[路由] 尝试 SISU 直通通道...');
      mcToken = await authenticateViaSisu(loginLiveCookies, userAgent);
      route = 'sisu';
      console.log('[路由] SISU 直通成功');
    } catch (sisuErr) {
      console.warn(`[路由] SISU 直通失败: ${(sisuErr && sisuErr.message) || sisuErr}`);
    }
  }

  if (!mcToken) {
    try {
      console.log('[路由] 尝试 OAuth 标准通道...');
      mcToken = await authenticateViaOAuth(cookies, userAgent);
      route = 'oauth';
      console.log('[路由] OAuth 成功');
    } catch (oauthErr) {
      if (oauthErr instanceof StepError && oauthErr.step !== 'unknown') {
        throw oauthErr;
      }
      throw new StepError(
        `所有认证通道均失败。OAuth 错误: ${(oauthErr && oauthErr.message) || oauthErr}`,
        'oauth',
        oauthErr
      );
    }
  }

  if (!mcToken) {
    throw new StepError('认证流程异常：未获得有效 Token', 'unknown');
  }

  setCache(cacheKey, mcToken);

  return { token: mcToken, warning, route };
}

export { StepError };
