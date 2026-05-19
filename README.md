# Minecraft Cookie to Token (Vercel Serverless)

将 Microsoft 账号 Cookie 转换为 Minecraft Access Token 的 Vercel Serverless 服务。

## 部署

1. 安装 [Vercel CLI](https://vercel.com/docs/cli)：`npm i -g vercel`
2. 在项目根目录运行：`vercel`
3. 按提示完成部署

或直接将本项目推送到 GitHub，在 Vercel 控制台导入即可。

## API 使用

### POST /api/cookie-to-token

**请求体：**
```json
{
  "cookies": "Netscape 格式或 name=value 格式的 Cookie 字符串"
}
```

**成功响应：**
```json
{
  "ok": true,
  "token": "Minecraft Access Token"
}
```

**失败响应：**
```json
{
  "ok": false,
  "error": "错误描述（中文）",
  "step": "authorize | token | xbl | xsts | mc_login | input"
}
```

## 技术细节

- 使用 Node.js 18+ 原生 `fetch` API，无额外依赖
- 5 秒单请求超时
- 同一 Cookie 内存缓存 2 小时（基于前 50 字符 SHA256 哈希）
- 不记录敏感信息，仅输出步骤进度

## 项目结构

```
├── api/
│   └── cookie-to-token.js   # API 入口
├── lib/
│   ├── cookie-auth.js        # 核心 OAuth 链路
│   └── http-utils.js         # fetch 封装
├── vercel.json                # Vercel 配置
├── package.json
└── README.md
```

## 错误排查

| step | 含义 |
|------|------|
| `input` | Cookie 格式错误或为空 |
| `authorize` | Cookie 过期或无效 |
| `token` | Authorization code 换 token 失败 |
| `xbl` | Xbox Live 认证失败 |
| `xsts` | XSTS 授权失败（账号问题） |
| `mc_login` | Minecraft 登录失败 |
