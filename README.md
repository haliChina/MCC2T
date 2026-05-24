# Cookie to Token - Minecraft Token 转换器

将 Microsoft 账号 Cookie 转换为 Minecraft Access Token 的 Web 工具。

## 工作原理

通过完整的 Microsoft OAuth 链路完成认证：

```
Cookie (__Host-MSAAUTHP) → Authorization Code → MS Access Token → XBL Token → XSTS Token → Minecraft Access Token
```

1. **Authorize** — 使用 Cookie 向 Microsoft 授权端点发起请求，获取授权码
2. **Token** — 用授权码换取 Microsoft Access Token
3. **XBL Auth** — 通过 Xbox Live 认证获取 XBL Token
4. **XSTS Auth** — 进行 XSTS 授权获取 XSTS Token
5. **Minecraft Login** — 调用 Mojang API 获取 Minecraft Access Token

## 功能特性

- 支持多种 Cookie 格式输入（Netscape、name=value、Cookie 字符串）
- 多账号并发转换（最多 5 个账号同时进行）
- 批量文件导入（支持 .txt / .json 多个文件）
- 队列管理与速率限制
- Cookie 过期时间检测与警告
- 结果缓存，相同 Cookie 2 小时内免重复转换
- Minecraft 像素风格 UI

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 `http://localhost:5173` 即可使用。

## 使用方法

### 单个 Cookie 转换
1. 从浏览器开发者工具中导出 `__Host-MSAAUTHP` Cookie
2. 粘贴到输入框中
3. 点击「转换」按钮
4. 复制生成的 Minecraft Access Token

### 批量转换
1. 点击「添加账号」增加槽位
2. 在每个槽位中粘贴对应的 Cookie
3. 点击「批量转换全部」并发处理
4. 也可使用「导入文件」一次性导入多个 Cookie 文件

### Cookie 格式要求

必须包含 `__Host-MSAAUTHP` 字段，支持以下格式：

- **Netscape 格式**（wget/curl 导出的 cookies.txt）
- **name=value 格式**（每行一个键值对）
- **Cookie 请求头字符串**（分号分隔）

## 技术栈

| 类别 | 技术 |
|------|------|
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 6 |
| 样式方案 | Tailwind CSS 3 |
| 路由 | React Router v7 |
| 状态管理 | Zustand |
| 图标 | Lucide React |
| API 部署 | Vercel Serverless Functions |

## 部署

项目可直接部署到 Vercel：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/haliChina/MCC2T)

```bash
# 构建
npm run build

# 本地预览构建产物
npm run preview
```

## 项目结构

```
MCC2T/
├── api/
│   └── cookie-to-token.js    # Vercel Serverless API 入口
├── lib/
│   ├── cookie-auth.js         # 核心转换逻辑（OAuth 链路）
│   └── http-utils.js          # HTTP 请求工具
├── src/
│   ├── components/            # UI 组件
│   │   ├── CookieSlotCard     # 单账号转换槽位
│   │   ├── BatchConvertButton # 批量转换按钮
│   │   ├── QueueStatusBar     # 队列状态栏
│   │   ├── MultiFileImportButton # 多文件导入
│   │   └── PixelBackground    # 像素风格背景
│   ├── hooks/                 # 自定义 Hooks
│   │   ├── useConvert         # 单次转换逻辑
│   │   ├── useQueueManager    # 队列管理
│   │   └── useRateLimiter     # 速率限制
│   └── pages/
│       └── Home.tsx           # 主页面
└── vercel.json                # Vercel 配置
```

## License

MIT
