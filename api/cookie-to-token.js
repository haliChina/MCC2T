/**
 * Vercel Serverless API 入口
 * POST /api/cookie-to-token
 */

import { cookiesToAccessToken, StepError } from '../lib/cookie-auth.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      error: '仅支持 POST 请求',
      step: 'input',
    });
    return;
  }

  const { cookies, ua, force } = req.body || {};

  if (!cookies || typeof cookies !== 'string' || cookies.trim().length === 0) {
    res.status(400).json({
      ok: false,
      error: '请提供 cookies 字段（Netscape 格式或 name=value 格式的字符串）',
      step: 'input',
    });
    return;
  }

  try {
    console.log('[API] 开始处理请求...');
    const { token, warning } = await cookiesToAccessToken(cookies, ua || null);

    if (warning && !force) {
      res.status(200).json({
        ok: true,
        warning,
        confirmRequired: true,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      token,
    });
  } catch (err) {
    const step = err instanceof StepError ? err.step : 'unknown';
    const message = err instanceof StepError
      ? err.message
      : `服务器内部错误: ${err.message || '未知异常'}`;

    console.error(`[API] 失败于步骤 [${step}]: ${message}`);

    const statusCode = step === 'input' ? 400 : 502;

    res.status(statusCode).json({
      ok: false,
      error: message,
      step,
    });
  }
}
