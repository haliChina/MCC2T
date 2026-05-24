# 多文件导入 + 队列 + 限流机制 - 实施计划

## 目标
- 支持多文件一次性导入（选择多个 .txt 文件），每个文件中的 Cookie 加入转换队列
- 实现请求计数与冷却机制：每 5 分钟最多 20 次请求，超限时自动等待冷却
- 通过队列管理器统一调度各槽位的转换任务

---

## 当前项目状态

| 项目 | 详情 |
|------|------|
| 技术栈 | React + TypeScript + Tailwind CSS + Vite |
| 设计风格 | Minecraft 像素风暗色主题 |
| 主页面 | `src/pages/Home.tsx` |
| 核心组件 | `CookieSlotCard`、`BatchConvertButton`、`FileImportButton` |
| 转换逻辑 | `useConvert` hook，调用 `/api/cookie-to-token` 接口 |
| 并发上限 | 当前最多 5 个槽位 |

---

## 设计方案

### 核心架构

**新增 QueueManager（队列管理器）**
- 统一管理所有转换请求的调度
- 维护请求计数器（滑动窗口：5 分钟 / 20 次）
- 当队列非空且未达限流上限时，自动取出下一项执行
- 支持暂停/恢复队列

**限流规则**
- 限制：5 分钟（300 秒）内最多 20 次请求
- 滑动窗口实现：记录每次请求的时间戳，过期自动清除
- 冷却检测：请求前检查计数器，达到上限时显示冷却倒计时
- 冷却时长计算：下一次可用时间 = 当前请求时间 + 5 分钟

**多文件导入**
- 修改 `FileImportButton` 支持 `multiple` 属性
- 每个文件内容作为一个队列项
- 支持 `.txt` 和 `.json` 文件格式
- 文件按名称排序依次入队

**队列 UI 展示**
- Header 下方添加队列状态栏（仅队列非空时显示）
- 显示：待处理数 / 转换中 / 冷却中 + 倒计时
- 每个 `CookieSlotCard` 显示其队列中的位置

---

## 实施步骤

### Step 1: 创建 `useRateLimiter` Hook
**文件**: `src/hooks/useRateLimiter.ts`

**功能**: 滑动窗口限流器，管理 5 分钟 20 次请求的限制

**API**:
```typescript
interface UseRateLimiterReturn {
  canProceed: boolean;           // 是否可以发起请求
  cooldownRemaining: number;     // 冷却剩余秒数（0 = 无冷却）
  requestCount: number;          // 当前窗口内请求数
  limit: number;                 // 上限（固定 20）
  windowMs: number;              // 窗口毫秒数（固定 300000 = 5分钟）
  tryRequest: () => boolean;     // 尝试发起请求，成功返回 true，失败返回 false
}
```

**实现要点**:
- 内部维护 `requestTimestamps: number[]` 数组
- `tryRequest()`: 清理过期时间戳 → 检查是否 < limit → 如果可以则记录新时间戳并返回 true
- `cooldownRemaining`: 计算距离下一次可用还剩多少秒（通过下一个过期时间计算）
- 使用 `setInterval` 每秒更新 `cooldownRemaining`
- useRef 存储 timestamps（避免重渲染），useState 存储 canProceed 和 cooldownRemaining

### Step 2: 创建 `useQueueManager` Hook
**文件**: `src/hooks/useQueueManager.ts`

**功能**: 管理 Cookie 转换队列，与限流器配合调度任务

**API**:
```typescript
interface QueueItem {
  id: string;
  cookies: string;
  fileName?: string;
  status: 'pending' | 'processing' | 'done' | 'failed';
  result?: ConvertResult;
  error?: string | null;
  slotId: string;
}

interface UseQueueManagerReturn {
  queue: QueueItem[];
  queueCount: number;           // 待处理数量
  isProcessing: boolean;       // 是否有任务在执行
  cooldownRemaining: number;    // 冷却剩余秒数
  addToQueue: (items: Omit<QueueItem, 'id' | 'status'>[]) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  startProcessing: (convertFn: (cookies: string) => Promise<void>) => void;
  pauseProcessing: () => void;
  resumeProcessing: () => void;
}
```

**实现要点**:
- 内部使用 `useRateLimiter`
- `startProcessing(convertFn)`: 开始处理队列，循环检查：
  - 当前是否冷却中 → 等待冷却结束
  - 队列是否非空 → 取出一项，调用 convertFn
  - convertFn 完成后标记该项为 done/failed，继续下一项
- 使用 `useRef` 存储处理函数，避免闭包问题
- 暂停/恢复通过 flag 控制循环

### Step 3: 创建 `QueueStatusBar` 组件
**文件**: `src/components/QueueStatusBar.tsx`

**功能**: 显示队列状态（待处理数、冷却倒计时）

**Props**:
```typescript
interface QueueStatusBarProps {
  queueCount: number;
  isProcessing: boolean;
  cooldownRemaining: number;
  requestCount: number;
  limit: number;
  onPauseResume: () => void;
  onClear: () => void;
  isPaused: boolean;
}
```

**视觉设计**（Minecraft 像素主题）:
- 全宽横条，像素边框
- 左侧：队列图标 + "队列: N 条待处理" 或 "冷却中: Xs"
- 中间：请求计数进度条（`请求计数 / 20`），颜色随接近限流变红
- 右侧：暂停/继续按钮 + 清空队列按钮
- 红色脉冲效果当接近限流时（≥15 次）
- 使用 `mc-stone-dark` 背景 + `mc-gold` 文字

### Step 4: 创建 `MultiFileImportButton` 组件（替换 FileImportButton）
**文件**: `src/components/MultiFileImportButton.tsx`

**功能**: 支持多文件选择导入

**Props**:
```typescript
interface MultiFileImportButtonProps {
  onFilesLoaded: (items: { content: string; fileName: string }[]) => void;
  disabled?: boolean;
}
```

**实现要点**:
- 修改 input 标签添加 `multiple` 属性
- 读取所有选中文件，按文件名排序
- 调用 `onFilesLoaded([...])` 传入所有文件内容数组
- 视觉上保持与原 `FileImportButton` 一致的设计
- 按钮文字改为 "导入文件"

### Step 5: 创建 `QueuedCookieSlotCard` 组件
**文件**: `src/components/QueuedCookieSlotCard.tsx`

**功能**: 增强版槽位卡片，支持队列状态显示

**Props**:
```typescript
interface QueuedCookieSlotCardProps {
  index: number;
  cookies: string;
  queuePosition?: number;     // 在队列中的位置（undefined = 不在队列中）
  queueStatus?: 'pending' | 'processing' | 'done' | 'failed';
  onCookiesChange: (value: string) => void;
  onRemove: () => void;
  canRemove: boolean;
  onConvert: () => void;
  loading: boolean;
  result: ConvertResult | null;
  error: string | null;
}
```

**与原 CookieSlotCard 差异**:
- 顶部标签显示队列位置（如 "队列 #3" 或旋转中的 "转换中..."）
- 结果展示保持原有逻辑
- 支持外部传入 `loading`、`result`、`error`（由父组件通过 queue manager 控制）

### Step 6: 重构 `CookieSlotCard`
**文件**: `src/components/CookieSlotCard.tsx`

**变更**:
- 添加 `convertFn` prop 来替代内部 `useConvert` hook
- 添加 `queuePosition`、`queueStatus` prop
- 通过 `useImperativeHandle` 暴露 `triggerConvert` 方法供父组件调用
- 移除内部 `useConvert` hook，改为纯受控组件

### Step 7: 重构 `Home.tsx`
**文件**: `src/pages/Home.tsx`

**变更**:
- 移除原有 `batchLoading` 状态和相关逻辑
- 引入 `useQueueManager` hook 管理队列
- 引入 `useRateLimiter` hook 供队列管理器使用
- `handleFileImport` → `handleFilesLoaded` 处理多文件导入
- 每个 `CookieSlotCard` 的 `convert` 由队列管理器通过 ref 调用
- 添加工具栏区域：多文件导入按钮 + 队列状态栏
- 布局调整：工具栏 → 队列状态栏 → 槽位列表 → 添加账号按钮

### Step 8: 修改 `BatchConvertButton`
**文件**: `src/components/BatchConvertButton.tsx`

**变更**:
- 添加 `queueCount` prop 显示队列待处理数量
- 当队列有内容时，文字更新为 "开始队列转换"
- 添加队列图标

---

## 文件清单

| 操作 | 文件路径 | 说明 |
|------|----------|------|
| 新建 | `src/hooks/useRateLimiter.ts` | 滑动窗口限流器 hook |
| 新建 | `src/hooks/useQueueManager.ts` | 队列管理器 hook |
| 新建 | `src/components/QueueStatusBar.tsx` | 队列状态栏组件 |
| 新建 | `src/components/MultiFileImportButton.tsx` | 多文件导入按钮组件 |
| 新建 | `src/components/QueuedCookieSlotCard.tsx` | 队列版槽位卡片组件 |
| 修改 | `src/components/CookieSlotCard.tsx` | 改为受控组件，支持队列状态 |
| 修改 | `src/components/BatchConvertButton.tsx` | 支持队列数量显示 |
| 修改 | `src/pages/Home.tsx` | 集成队列管理和限流机制 |
| 修改 | `src/components/FileImportButton.tsx` | 可选择删除（已被 MultiFileImportButton 替代）或保留 |

---

## 限流机制详解

### 滑动窗口算法
```
窗口大小: 5 分钟 (300,000 ms)
请求上限: 20 次

时间戳数组: [t1, t2, t3, ...]
- t1 = 最早的请求时间
- 每次请求前，清理所有 < 当前时间 - 5分钟 的时间戳
- 如果清理后数组长度 < 20，则允许请求
- 请求成功后，将当前时间戳加入数组
```

### 冷却时间计算
```
下一次可用时间 = 最近一次请求时间 + 5分钟
冷却剩余 = max(0, 下一次可用时间 - 当前时间)
```

### 与队列的配合
```
1. 队列取出待处理项
2. 检查限流器 canProceed
   - 如果可执行：执行转换，限流器 +1
   - 如果冷却中：等待 cooldownRemaining 秒后重试
3. 转换完成后（无论成功失败），继续下一项
4. 队列为空时停止
```

---

## 前置条件确认
- 无需安装额外依赖
- 无需修改 Tailwind 配置
- 复用现有 UI 组件的像素风格设计
- 复用 `useConvert` hook 的 API 调用逻辑