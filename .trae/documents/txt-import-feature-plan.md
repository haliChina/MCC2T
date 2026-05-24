# 导入 TXT 功能 - 实施计划

## 目标
在当前 Cookie to Token 页面中添加"导入 TXT"功能，用户可以通过点击按钮选择本地 `.txt` 文件，自动将文件内容填充到 Cookie 输入框中。

---

## 当前项目状态

| 项目 | 详情 |
|------|------|
| 技术栈 | React + TypeScript + Tailwind CSS + Vite |
| 设计风格 | Minecraft 像素风暗色主题 |
| 主页面 | `src/pages/Home.tsx` |
| 核心组件 | `CookieInput`、`ConvertButton`、`ResultDisplay`、`PixelBackground` |
| 自定义配色 | `mc-green`、`mc-gold`、`mc-stone`、`mc-obsidian` 等 |
| 字体 | `Press Start 2P`（像素标题）、`JetBrains Mono`（等宽正文） |

### 现有页面布局（从上到下）：
1. **Header**：图标 + 标题 "Cookie to Token" + 分隔线
2. **CookieInput**：带 "Cookie" 标签的 textarea（48行高）
3. **ConvertButton**：Minecraft 风格的"转换为 Token"按钮
4. **ResultDisplay**：成功/失败结果展示
5. **Footer**：快捷键提示 + 版本号

---

## 实施步骤

### Step 1: 创建 `FileImportButton` 组件
**文件**: `src/components/FileImportButton.tsx`

- **Props**:
  - `onFileLoaded: (content: string, fileName: string) => void` — 文件读取成功回调
  - `disabled?: boolean` — 禁用状态（转换中时禁用）

- **功能实现**:
  - 使用隐藏的 `<input type="file" accept=".txt">` 触发文件选择
  - 通过 `FileReader.readAsText()` 读取文件内容
  - 读取成功后调用 `onFileLoaded` 回调
  - 通过 `ref` 关联按钮点击与隐藏 input 的 click 事件

- **视觉设计**（匹配 Minecraft 像素主题）:
  - 小型按钮，与 ConvertButton 风格统一
  - 使用 `mc-gold` 边框 + `mc-stone-dark` 背景
  - 像素风 `border-b-2 border-r-2` 3D 按钮效果
  - 包含上传图标（SVG）+ "导入 TXT" 文字
  - 字体使用 `font-pixel`，字号 `text-[10px]`
  - hover 时边框变亮（`mc-gold-light`）
  - disabled 时降低透明度

### Step 2: 修改 `Home.tsx` 集成导入功能

- **新增状态**: `importedFileName`（可选，用于显示已导入的文件名）
- **新增回调**: `handleFileImport(content: string, fileName: string)`
  - 将 content 设置到 `cookies` state
  - 记录 `importedFileName`
- **布局变更**: 在 header 分隔线下方、CookieInput 上方，新增一个工具栏行，包含 `FileImportButton`
- **工具栏行设计**:
  - 水平 flex 布局，右对齐
  - 当有导入文件名时，在按钮左侧显示文件名标签（小号像素字体，金色）
  - 不影响现有布局结构

### Step 3: 验证与测试

- 启动开发服务器确认页面正常渲染
- 测试导入 .txt 文件功能：点击按钮 → 选择文件 → 内容填充到 textarea
- 测试禁用状态（转换中按钮不可点击）
- 验证风格一致性

---

## 文件清单

| 操作 | 文件路径 | 说明 |
|------|----------|------|
| 新建 | `src/components/FileImportButton.tsx` | 导入 TXT 按钮组件 |
| 修改 | `src/pages/Home.tsx` | 集成导入功能 + 添加工具栏行 |

---

## 前置条件确认
- 无需安装额外依赖（使用浏览器原生 FileReader API）
- 无需修改 tailwind 配置（复用现有自定义颜色和动画）
- 无需修改 `CookieInput` 组件（保持其简洁性）