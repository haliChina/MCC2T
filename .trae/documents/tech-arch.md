# 技术架构 - Minecraft Cookie to Token 转换器 UI

## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A[React 应用]
        B[状态管理]
        C[UI 组件]
    end
    
    subgraph "服务层"
        D[Vercel Serverless API]
    end
    
    A --> B
    B --> C
    C --> "|POST /api/cookie-to-token| D"
```

## 2. 技术说明

- **前端**: React@18 + Tailwind CSS@3 + Vite
- **初始化工具**: Vite (vite-init)
- **后端**: 已有 Vercel Serverless API
- **数据库**: 无需数据库

## 3. 路由定义

| 路由 | 用途 |
|-----|------|
| / | 主页面，包含 Cookie 输入和 Token 转换功能 |

## 4. API 定义

### POST /api/cookie-to-token

**请求类型:**
```typescript
interface ConvertRequest {
  cookies: string;
}
```

**成功响应:**
```typescript
interface SuccessResponse {
  ok: true;
  token: string;
}
```

**失败响应:**
```typescript
interface ErrorResponse {
  ok: false;
  error: string;
  step: 'input' | 'authorize' | 'token' | 'xbl' | 'xsts' | 'mc_login' | 'unknown';
}
```

## 5. 组件结构

```
src/
├── App.tsx           # 主应用组件
├── components/
│   ├── CookieInput.tsx    # Cookie 输入组件
│   ├── ConvertButton.tsx  # 转换按钮组件
│   ├── ResultDisplay.tsx  # 结果展示组件
│   └── CopyButton.tsx     # 复制按钮组件
├── hooks/
│   └── useConvert.ts      # 转换逻辑 Hook
├── styles/
│   └── index.css          # 全局样式 + Tailwind
└── main.tsx               # 入口文件
```

## 6. 状态管理

使用 React useState 管理以下状态:
- `cookies`: 用户输入的 Cookie 字符串
- `result`: 转换结果 (token 或 null)
- `error`: 错误信息
- `loading`: 加载状态

## 7. 部署架构

```
Vercel
├── /api/cookie-to-token  # 现有 API
└── /                     # 新增静态前端页面
```

前端构建产物将通过 Vercel 自动部署为静态页面，与现有 API 共存于同一域名下。
