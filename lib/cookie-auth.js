/**
 * 核心转换逻辑 - Cookie → Minecraft Access Token
 * 完整 OAuth 链路：authorize → token → xbl → xsts → mc_login
 */

const { StepError, getWithRedirects, postForm, postJson } = require('./http-utils');
const crypto = require('crypto');

// ── 内存缓存 ──────────────────────────────────────────
// key: cookie 前 50 字符的 SHA256 摘要
// value: { token: string, expires: number }
const cache = new Map();
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 小时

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
  // 限制缓存大小，防止内存泄漏
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
  cache.set(key, { token, expires: Date.now() + CACHE_TTL_MS });
}

// ── Cookie 解析 ────────────────────────────────────────
/**
 * 支持 Netscape 格式和简单 name=value 格式
 * 返回 "name1=value1; name2=value2" 字符串
 */
function parseCookies(raw) {
  if (!raw || typeof raw !== 'string') {
    throw new StepError('Cookie 字符串为空或格式错误', 'input');
  }

  const trimmed = raw.trim();
  const pairs = [];

  // 检测是否为 Netscape 格式（包含制表符分隔的行）
  const lines = trimmed.split(/\r?\n/);
  let isNetscape = false;

  for (const line of lines) {
    const l = line.trim();
    if (!l || l.startsWith('#')) {
      if (l.includes('Netscape')) isNetscape = true;
      continue;
    }
    // Netscape 格式: domain\tflags\tpath\tsecure\texpiry\tname\tvalue
    const parts = l.split('\t');
    if (parts.length >= 7) {
      isNetscape = true;
      const name = parts[5].trim();
      const value = parts[6].trim();
      if (name) pairs.push(`${name}=${value}`);
    }
  }

  // 如果没解析到 Netscape 行，尝试 name=value 格式
  if (!isNetscape || pairs.length === 0) {
    // 按 ; 分割
    const segments = trimmed.split(/;\s*/);
    for (const seg of segments) {
      const idx = seg.indexOf('=');
      if (idx > 0) {
        const name = seg.slice(0, idx).trim();
        const value = seg.slice(idx + 1).trim();
        if (name) pairs.push(`${name}=${value}`);
      }
    }
  }

  if (pairs.length === 0) {
    throw new StepError('未能从输入中解析出任何 Cookie 键值对', 'input');
  }

  return pairs.join('; ');
}

// ── OAuth 链路常量 ─────────────────────────────────────
const CLIENT_ID = '00000000402b5328';
const REDIRECT_URI = 'https://login.live.com/oauth20_desktop.srf';
const SCOPE = 'service::user.auth.xboxlive.com::MBI_SSL';

// ── Step 1: 获取 Authorization Code ───────────────────
async function getAuthCode(cookieHeader) {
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
    const result = await getWithRedirects(url, { Cookie: cookieHeader });
    finalUrl = result.finalUrl;
  } catch (err) {
    throw new StepError(`授权请求失败: ${err.message}`, 'authorize', err);
  }

  // 从最终 URL 提取 code
  const parsed = new URL(finalUrl);
  const code = parsed.searchParams.get('code');

  if (!code) {
    // 可能有错误参数
    const error = parsed.searchParams.get('error');
    const errorDesc = parsed.searchParams.get('error_description');
    const msg = error
      ? `授权失败: ${error} - ${errorDesc || '未知原因'}`
      : '未能从重定向中提取 authorization code，Cookie 可能已过期';
    throw new StepError(msg, 'authorize');
  }

  console.log('[Step 1] 成功获取 code');
  return code;
}

// ── Step 2: 换取 MS Access Token ──────────────────────
async function getMsToken(code) {
  console.log('[Step 2] 用 code 换取 MS Access Token...');

  let resp;
  try {
    resp = await postForm('https://login.live.com/oauth20_token.srf', {
      client_id: CLIENT_ID,
      code,
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT_URI,
    });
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

// ── Step 3: Xbox Live 认证 ────────────────────────────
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

// ── Step 4: XSTS 授权 ────────────────────────────────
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
    // XSTS 常见错误码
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

// ── Step 5: Minecraft 登录 ────────────────────────────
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

// ── 主入口 ─────────────────────────────────────────────
/**
 * 将 Cookie 字符串转换为 Minecraft Access Token
 * @param {string} cookieString - Netscape 或 name=value 格式的 Cookie
 * @returns {Promise<string>} Minecraft Access Token
 */
async function cookiesToAccessToken(cookieString) {
  // 解析 Cookie
  const cookieHeader = parseCookies(cookieString);

  // 检查缓存
  const cacheKey = getCacheKey(cookieString);
  const cached = getFromCache(cacheKey);
  if (cached) {
    console.log('[缓存] 命中缓存，直接返回');
    return cached;
  }

  // 执行完整 OAuth 链路
  const code = await getAuthCode(cookieHeader);
  const msToken = await getMsToken(code);
  const { xblToken, uhs } = await xblAuth(msToken);
  const xstsToken = await xstsAuth(xblToken);
  const mcToken = await mcLogin(uhs, xstsToken);

  // 写入缓存
  setCache(cacheKey, mcToken);

  return mcToken;
}

module.exports = { cookiesToAccessToken, parseCookies, StepError };
