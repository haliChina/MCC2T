# 并发转换功能 - 实施计划

## 目标
在 Cookie to Token 页面中添加并发转换支持，允许多个 Cookie 账号同时转换，标注为测试版并显示并发限额。

---

## 设计方案

### 架构思路
- **渐进增强**：默认 1 个账号槽位（与现有体验一致），用户可通过"添加账号"按钮扩展
- **并发上限**：最多 5 个槽位
- **独立转换**：每个槽位有自己的 Cookie 输入框、转换按钮和结果展示
- **批量转换**：当槽位 > 1 时，显示"批量转换全部"按钮，并发执行（受限额控制）
- **测试版标注**：Header 标题旁显示醒目的"测试版"徽章

### 页面布局（从上到下）
1. **Header**：图标 + "Cookie to Token" 标题 + 🔶 "测试版" 徽章 + 分隔线
2. **工具栏**：已导入文件名 + 导入 TXT 按钮（现有）
3. **第一个槽位**（主账号）：CookieInput + 转换按钮
4. **并发控制栏**："添加账号"按钮 + 并发数显示 + "批量转换全部"按钮
5. **额外槽位列表**：每个槽位 = 紧凑的 Cookie 输入 + 转换按钮 + 结果
6. **Footer**：快捷键提示 + 版本号

---

## 实施步骤

### Step 1: 创建 `CookieSlotCard` 组件
**文件**: `src/components/CookieSlotCard.tsx`

功能：紧凑的单账号 Cookie 转换槽位卡片

**Props**:
- `index: number` — 槽位编号（从 1 开始）
- `cookies: string` — 当前 Cookie 内容
- `onCookiesChange: (value: string) => void` — 内容变更回调
- `onConvert: () => void` — 转换触发
- `onRemove: () => void` — 移除槽位
- `loading: boolean` — 转换中
- `result: ConvertResult` — 转换结果
- `error: string | null` — 错误信息
- `canRemove: boolean` — 是否可移除（至少保留 1 个）

**视觉设计**（Minecraft 像素主题）：
- 像素边框卡片（`pixel-border-static` 风格）
- 顶部行：槽位标签 "账号 #N" + 移除按钮 `[×]`
- 紧凑 textarea（h-32，比主输入框矮）
- 底部行：转换按钮 + 结果展示（成功/失败，内联显示）
- 使用 `mc-gold` 边框、`mc-stone-dark` 背景

### Step 2: 创建 `BatchConvertButton` 组件
**文件**: `src/components/BatchConvertButton.tsx`

功能：批量并发转换按钮，带进度显示

**Props**:
- `onClick: () => void` — 批量转换
- `loading: boolean` — 是否有转换在进行
- `total: number` — 总槽位数
- `completed: number` — 已完成数
- `limit: number` — 并发限额

**视觉设计**：
- 全宽像素按钮
- 显示进度文字："批量转换 (2/5)" 或 "转换中... 1/5"
- `mc-gold` 主题色，区别于单账号的 `mc-green` 按钮

### Step 3: 修改 `Home.tsx` 集成并发功能

**新增状态**:
```typescript
const MAX_SLOTS = 5;
// slots 存储额外槽位（第 2 个起），第 1 个槽位沿用现有的 cookies state
const [slots, setSlots] = useState<SlotData[]>([]);
```

**SlotData 类型**:
```typescript
interface SlotData {
  id: string;
  cookies: string;
}
```

每个额外槽位通过独立的 `useConvert` hook 管理自身的 loading/result/error。

**新增方法**:
- `addSlot()` — 添加新槽位（检查 MAX_SLOTS 限制）
- `removeSlot(id)` — 移除槽位
- `updateSlot(id, cookies)` — 更新槽位 Cookie 内容
- `convertAll()` — 并发转换所有槽位（使用 Promise.allSettled）

**布局变更**:
- Header：标题右侧添加 "测试版" 徽章
- 第一个槽位下方：并发控制栏（"添加账号" + 批量转换按钮）
- 额外槽位列表：渲染 slots.map → CookieSlotCard
- 当 slots.length > 0 时显示批量转换按钮

**Beta 徽章设计**:
- 位于标题 "Cookie to Token" 右侧
- 像素小标签：橙黄色背景 `bg-mc-gold/20`，边框 `border-mc-gold/40`
- 文字："测试版"（font-pixel text-[8px]）
- 带 tooltip 提示："并发功能处于测试阶段，可能存在不稳定性"

---

## 文件清单

| 操作 | 文件路径 | 说明 |
|------|----------|------|
| 新建 | `src/components/CookieSlotCard.tsx` | 紧凑的账号槽位卡片组件 |
| 新建 | `src/components/BatchConvertButton.tsx` | 批量并发转换按钮 |
| 修改 | `src/pages/Home.tsx` | 集成多槽位管理 + Beta 徽章 |

---

## 前置条件确认
- 无需安装额外依赖
- 无需修改 Tailwind 配置
- 复用现有 `useConvert` hook（每个槽位独立实例）
- 复用 `CookieInput` 的样式模式
- 复用 `ResultDisplay` 的视觉风格
- 浏览器原生 `Promise.allSettled` 实现并发