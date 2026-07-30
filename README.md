<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="MCC2T — Microsoft Cookie to Minecraft token exchange">
</p>

<p align="center">
  <a href="https://c-t.userhali.com"><strong>在线使用</strong></a> ·
  <a href="#认证链路">认证链路</a> ·
  <a href="#安全边界">安全边界</a> ·
  <a href="#本地开发">本地开发</a>
</p>

## Cookie to Token

MCC2T 接收 Microsoft 账户 Cookie，通过 Vercel Serverless API 完成 Microsoft OAuth、Xbox Live、XSTS 与 Minecraft Services 认证交换，最终返回 Minecraft Access Token。

支持手动粘贴、TXT/JSON 文件导入、多槽位和客户端队列处理。

<p align="center">
  <img src="./assets/readme/logic.svg" width="100%" alt="MCC2T 浏览器、Vercel Function 与外部身份服务之间的凭据流">
</p>

## 认证链路

```text
Microsoft Cookie
      │
      ▼
OAuth authorization code
      │
      ▼
Microsoft access token
      │
      ▼
Xbox Live token + user hash
      │
      ▼
XSTS token
      │
      ▼
Minecraft access token
```

Serverless API 对每一步分别返回错误标识：`input`、`authorize`、`token`、`xbl`、`xsts` 或 `mc_login`，便于定位过期 Cookie、Xbox 档案和账号区域等问题。

## 功能

- 解析 Netscape Cookie 文件、`name=value` 列表和 Cookie Header
- 优先提取 `__Host-MSAAUTHP`
- 提示 Cookie 已过期或即将过期
- 最多 5 个可见账号槽位
- TXT/JSON 多文件导入和排队处理
- 复制成功返回的 Minecraft Access Token
- 客户端滑动窗口限制：5 分钟内 20 次请求
- Serverless 实例内 2 小时成功 Token 缓存

## 安全边界

> [!WARNING]
> Microsoft Cookie 和 Minecraft Access Token 都是账户凭据。获得它们的人可能以对应账户身份执行操作。只处理你本人拥有或明确获授权的账户。

这不是纯前端转换：

1. 浏览器将 Cookie 和 User-Agent 发送到 `/api/cookie-to-token`。
2. Vercel Function 携带 Cookie 请求 Microsoft 登录端点。
3. 中间 Token 会在函数内存中参与后续 Xbox/Minecraft 交换。
4. 成功结果会在 Serverless 实例内存中缓存约 2 小时；实例回收后缓存消失。

还需要注意：

- 当前 API 没有身份验证，且 Vercel 配置允许跨域 `POST`。
- 5 分钟 20 次限制在客户端 Hook 中实现，不是服务端防滥用措施。
- 生产部署应增加服务端速率限制、来源限制、认证和日志脱敏。
- 不要把 Cookie 或 Token 写入 Issue、聊天记录、截图、构建日志或公开文件。
- 使用后应关闭页面；若凭据可能泄露，请撤销相关登录会话。

## 本地开发

```bash
git clone https://github.com/haliChina/MCC2T.git
cd MCC2T
npm install
npm run dev
```

常用命令：

```bash
npm run check     # TypeScript 检查
npm run lint      # ESLint
npm run build     # tsc + Vite 生产构建
npm run preview   # 预览 dist
```

仅启动 Vite 开发服务器时，`/api/cookie-to-token` 仍需要兼容 Vercel Functions 的本地环境。完整联调可使用 Vercel CLI。

## 部署

仓库包含 `vercel.json`：

- 前端构建：`npm run build`
- 静态输出：`dist/`
- API：`api/cookie-to-token.js`
- 单次函数最大执行时间：60 秒

导入仓库到 Vercel 后即可按配置构建。公开部署前应先加固 API 权限和速率限制。

## 技术栈

- React 18 + TypeScript
- Vite 6 + Tailwind CSS
- Zustand
- Vercel Serverless Functions
- Node.js 原生 `fetch` 与 `crypto`

## License

当前仓库未包含明确的开源许可证文件。在复制、修改或再分发代码前，请先向维护者确认授权范围。
