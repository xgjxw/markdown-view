# Markdown/Mermaid Quick Viewer 项目进度

## 1. 最初目标

做一个系统级 Markdown/Mermaid 快速预览工具，解决飞书、CLI、聊天窗口、日志窗口等纯文本环境无法直接渲染 Markdown 和 Mermaid 的问题。

核心目标：

- 选中文本后可以快速触发预览。
- 支持普通 Markdown 渲染。
- 支持 Mermaid 图渲染。
- Mermaid 图支持缩放、拖拽平移、全屏查看。
- 支持编辑原始 Markdown/Mermaid 文本并重新渲染。
- 最终打包成可执行文件，方便本地常驻使用。

## 2. 核心使用场景

### 2.1 飞书 AI 长回复

飞书 AI 会输出大量文字或 Mermaid 代码，但聊天界面不能直接渲染 Mermaid。用户希望选中文本后快速打开一个独立渲染窗口。

### 2.2 CLI/终端输出

即使在 CLI 中，AI 或程序输出的 Markdown/Mermaid 也只能显示为纯文本，无法直接查看结构化图表。

### 2.3 其他文本环境

包括浏览器页面、IDE、日志工具、聊天工具、文档片段等，只要能复制文本，就可以用本工具渲染。

## 3. 产品形态

第一阶段采用桌面应用 MVP：

- Windows 可执行文件。
- 启动后可常驻。
- 通过快捷键触发预览。
- 后续再支持划词自动触发或悬浮按钮。

## 4. 触发方式规划

### MVP 阶段

```text
选中文本
→ Ctrl+C
→ 按全局快捷键
→ 从剪贴板读取文本
→ 打开渲染窗口
```

### 后续阶段

```text
选中文本
→ 自动出现悬浮按钮
→ 点击按钮
→ 打开渲染窗口
```

或：

```text
选中文本
→ 全局快捷键自动复制选区
→ 打开渲染窗口
```

## 5. MVP 功能范围

- [ ] 初始化 Electron + React + Vite + TypeScript 项目。
- [ ] 实现主窗口或预览浮窗。
- [ ] 实现全局快捷键触发。
- [ ] 读取剪贴板文本。
- [ ] Markdown 渲染。
- [ ] Mermaid fenced code block 渲染。
- [ ] 纯 Mermaid 语法自动识别并渲染。
- [ ] Markdown + Mermaid 混合渲染。
- [ ] Mermaid 图缩放。
- [ ] Mermaid 图拖拽平移。
- [ ] 原始文本编辑区。
- [ ] 编辑后重新渲染。
- [ ] 一键复制源码。
- [ ] 基础打包为 Windows 可执行文件。

## 6. 后续增强功能

- [ ] 划词自动触发。
- [ ] 悬浮按钮。
- [ ] 系统托盘常驻。
- [ ] 窗口置顶。
- [ ] 暗色/亮色主题切换。
- [ ] Mermaid 图导出 PNG/SVG。
- [ ] Markdown 导出 HTML/PDF。
- [ ] 历史记录。
- [ ] 标注/高亮。
- [ ] 选中文本一键生成摘要、任务清单、Mermaid 图。
- [ ] 飞书 Bot 或飞书文档回流。
- [ ] 后续迁移或另做 Tauri 版本。

## 7. 技术路线

MVP 采用 Electron，而不是 Tauri。

原因：

- 当前环境已经具备 Node.js、npm、Git。
- 当前未安装 Rust/Cargo、Visual Studio Build Tools、WebView2 检测不完整。
- Electron 可以更快验证核心交互和渲染能力。

推荐技术栈：

- 桌面壳：Electron
- 前端构建：Vite
- UI 框架：React
- 语言：TypeScript
- Markdown 渲染：markdown-it
- Mermaid 渲染：mermaid
- 编辑器：CodeMirror 6 或 Monaco Editor
- Mermaid 缩放/平移：svg-pan-zoom 或 d3-zoom
- 打包：electron-builder 或 Electron Forge

## 8. 当前环境检测结果

工作目录：

```text
D:\workspace\myself\makrdown-view
```

当前状态：

- 目录为空。
- 没有 `package.json`。
- 不是 Git 仓库。
- 可以从零初始化项目。

已安装：

| 工具 | 状态 |
|---|---|
| Node.js | v24.14.0 |
| npm | 11.9.0 |
| npx | 可用 |
| Git | 2.51.2 |
| Python | 3.14.3 |
| pip | 26.1.1 |
| winget | 1.28.240 |
| choco | 可用 |
| rg | 可用 |

未安装或未检测到：

| 工具 | 状态 | 影响 |
|---|---|---|
| pnpm | 未安装 | 不影响 MVP，可用 npm |
| yarn | 未安装 | 不影响 |
| bun | 未安装 | 不影响 |
| rustc | 未安装 | Tauri 需要 |
| cargo | 未安装 | Tauri 需要 |
| Visual Studio Build Tools / vswhere | 未检测到 | Tauri Windows 构建通常需要 |
| WebView2 Runtime | 未从注册表检测到 | Tauri 运行可能需要 |

## 9. 当前决策

- 第一版不做 Tauri，先做 Electron MVP。
- 第一版优先支持快捷键触发，不优先做划词自动弹窗。
- 第一版核心闭环是：剪贴板文本输入 → Markdown/Mermaid 渲染 → 编辑 → 重新渲染。

## 10. 当前进度

- [x] 明确原始需求。
- [x] 调研飞书、CLI 等纯文本环境的 Mermaid 渲染痛点。
- [x] 调研开源 Markdown/Mermaid/标注工具方向。
- [x] 确定第一阶段采用 Electron MVP。
- [x] 完成环境检测。
- [x] 创建项目进度文档。
- [x] 初始化 Electron + React + Vite + TypeScript 项目脚手架。
- [x] 安装项目依赖。
- [x] 实现基础 Electron 主进程和 preload 通信。
- [x] 实现 `Ctrl+Shift+M` 全局快捷键读取剪贴板并打开窗口。
- [x] 实现 Markdown 源码编辑区。
- [x] 实现 Markdown 预览区。
- [x] 实现 Mermaid fenced code block 渲染。
- [x] 实现纯 Mermaid 文本自动包裹为 Mermaid 代码块。
- [x] 实现 Mermaid 图缩放和拖拽平移。
- [x] 实现读取剪贴板按钮。
- [x] 实现复制源码按钮。
- [x] 完成 `npm run build` 构建检查。
- [x] 修复 Electron 二进制安装不完整问题。
- [x] 本地开发版已启动。
- [ ] 本地运行人工验收。
- [ ] Windows 可执行文件打包。

## 12. 运行记录

### 2026-05-22

执行 `npm run dev` 时首次失败：

```text
Electron failed to install correctly
```

原因：

- 初次 `npm install` 超时，中断了 Electron 二进制下载。
- `node_modules/electron/dist` 缺失。

处理方式：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:npm_config_electron_mirror='https://npmmirror.com/mirrors/electron/'
node node_modules\electron\install.js
```

处理后开发版已启动：

- Vite: `http://127.0.0.1:5173`
- Electron 窗口标题：`Markdown Mermaid Quick Viewer`

### 快捷键读取内容修正与回滚

用户测试发现：选中 Mermaid 文本后按 `Ctrl+Shift+M`，应用读取到的是剪贴板里的旧微信公众号链接。

原因：

- 原逻辑只读取剪贴板。
- 没有主动复制当前选区。

处理方式：

- 窗口改为置顶浮窗。
- 窗口尽量出现在鼠标附近。

后续尝试过在 `Ctrl+Shift+M` 触发时通过 PowerShell `SendKeys` 模拟 `Ctrl+C`，但该方案会影响当前焦点窗口和中文输入法状态，用户测试时出现输入状态异常。

决策：

- 已回滚模拟 `Ctrl+C` 逻辑。
- 暂时保留安全方案：只读取剪贴板。
- 后续如果要支持“选中文本后直接触发”，需要改用更可靠的 Windows 原生实现，例如：
  - UI Automation 读取当前选区。
  - 独立 native helper。
  - 或明确采用“先复制，再快捷键”的产品交互。

### 开发脚本修正

发现 `wait-on http://127.0.0.1:5173` 在当前环境会超时，即使 Vite 实际可访问。

处理方式：

- 将开发脚本改为等待 TCP 端口：

```text
wait-on tcp:127.0.0.1:5173
```

## 11. 下一步

运行开发版进行人工验收：

```bash
npm run dev
```

重点检查：

- 应用能否正常启动。
- 复制 Mermaid 代码后按 `Ctrl+Shift+M` 是否能加载剪贴板。
- 普通 Markdown 是否能正常渲染。
- Mermaid 图是否能正常渲染。
- Mermaid 图是否能缩放和拖拽。
- 源码编辑后预览是否自动刷新。
