# Markdown Mermaid Quick Viewer

一个面向 Windows 桌面环境的 Markdown / Mermaid 快速预览工具。它适合用来查看来自 AI 对话、命令行、日志、文档片段里的 Markdown 和 Mermaid 图表内容。

## 功能特性

- 系统级悬浮入口，常驻桌面
- 全局快捷键 `Ctrl+Shift+M` 快速打开预览
- 支持读取当前选中文本；读取失败时回退到剪贴板文本
- 支持标准 Markdown 渲染
- 支持 Mermaid fenced code block 渲染
- 支持纯 Mermaid 文本自动识别并渲染
- 支持混合 Markdown + Mermaid 内容
- 支持代码高亮
- 支持预览缩放
- 支持预览窗口透明度切换
- 支持托盘菜单和隐藏到托盘
- 支持 Electron 打包为 Windows 安装包

## 使用场景

- 在飞书、微信、浏览器、IDE 或 AI 对话窗口中快速预览 Markdown 回复
- 将命令行输出里的 Mermaid 图表一键渲染成可读图形
- 临时查看流程图、时序图、类图、状态图、甘特图、ER 图等 Mermaid 语法
- 在纯文本环境中补齐 Markdown / Mermaid 的可视化阅读体验

## 快速开始

### 环境要求

- Node.js 20+
- npm
- Windows 10 / 11

### 安装依赖

```bash
npm install
```

### 开发运行

```bash
npm run dev
```

启动后会同时运行：

- Vite 开发服务：`http://127.0.0.1:5173`
- Electron 桌面应用

### 生产构建

```bash
npm run build
```

### 打包 Windows 安装包

```bash
npm run dist
```

打包产物输出到：

```text
release/
```

## GitHub Actions 自动发布

仓库已配置 GitHub Actions：`.github/workflows/release.yml`。

触发方式：

- 推送版本标签 `v*` 时自动构建 Windows 安装包，并上传到 GitHub Release
- 也可以在 GitHub Actions 页面手动运行 workflow，手动运行只产出构建 artifact，不创建 Release

发布新版本示例：

```bash
git tag v0.1.0
git push origin v0.1.0
```

构建产物包括：

- `Markdown Mermaid Quick Viewer-<version>-win-x64.exe`
- `latest.yml`
- `.blockmap`

## 使用方式

### 方式一：快捷键预览

1. 选中一段 Markdown 或 Mermaid 文本
2. 按 `Ctrl+Shift+M`
3. 应用会尝试读取选中文本并打开全屏预览层
4. 如果读取选中文本失败，则使用剪贴板里的文本

### 方式二：剪贴板预览

1. 复制一段 Markdown 或 Mermaid 文本
2. 点击悬浮条上的“预览”
3. 查看渲染结果

### 方式三：托盘菜单

- 单击托盘图标：显示悬浮条
- 双击托盘图标：预览剪贴板内容
- 右键托盘图标：打开菜单，可预览剪贴板或退出应用

## 支持的 Mermaid 输入

标准 fenced code block：

````markdown
```mermaid
flowchart TD
  A[复制 Markdown] --> B[打开 Quick Viewer]
  B --> C[渲染 Mermaid]
```
````

纯 Mermaid 文本也可以直接输入：

```text
flowchart TD
  A[Start] --> B[Preview]
```

应用会自动包装为 Mermaid 代码块后渲染。

## 快捷键和交互

| 操作 | 说明 |
| --- | --- |
| `Ctrl+Shift+M` | 读取选中文本或剪贴板并打开预览 |
| `Esc` | 关闭预览层，回到悬浮条 |
| `Ctrl + 鼠标滚轮` | 缩放预览内容 |
| `+ / -` 按钮 | 放大或缩小预览内容 |
| 透明度按钮 | 切换悬浮条 / 遮罩透明度 |
| 隐藏按钮 | 隐藏到系统托盘 |

## 项目结构

```text
.
├── electron/
│   ├── main.cjs          # Electron 主进程、窗口、托盘、快捷键
│   └── preload.cjs       # 安全暴露 IPC API
├── src/
│   ├── App.tsx           # React UI 和渲染逻辑
│   ├── main.tsx          # React 入口
│   ├── styles.css        # 应用样式
│   └── vite-env.d.ts     # Vite / Window 类型声明
├── article-images/       # 文档或文章图片素材
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 技术栈

- Electron
- React
- TypeScript
- Vite
- markdown-it
- Mermaid
- highlight.js
- electron-builder

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发环境 |
| `npm run build` | TypeScript 检查并构建前端资源 |
| `npm run start` | 启动 Electron 应用，使用已构建的 `dist/` |
| `npm run dist` | 构建并打包 Windows 安装包 |

## 注意事项

- 当前主要面向 Windows 使用和打包。
- 快捷键读取选中文本依赖系统复制行为；在少数应用中可能读取不到选区，此时会回退到剪贴板内容。
- `dist/`、`release/`、`node_modules/` 不提交到 Git，均可通过安装依赖和构建命令重新生成。

## 后续计划

- 支持导出 Mermaid 为 PNG / SVG
- 支持 Markdown 导出 HTML / PDF
- 支持历史记录
- 支持更稳定的 Windows 原生选区读取
- 支持主题切换
- 优化 Mermaid 大图的拖拽和平移体验
