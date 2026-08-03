# 产品概览

## 定位

**梦笺（Dreamline）** — 私密梦境日记，H5 / PWA。

- 记梦、时间线浏览、手动关联梦境、问答式自我对照解析、本地导出。
- **本地优先**：数据在浏览器 IndexedDB（Dexie），无后端、无账号、无线上 AI。
- 文案与 UI 为中文；品牌强调「记梦如笺，串梦成线」。

当前版本：`0.1.0`（初始文字版已完成）。版本规范与发版步骤见 [versioning.md](./versioning.md)。

## 技术栈

| 层 | 选型 |
|----|------|
| UI | React 19 + React Router 7 |
| 构建 | Vite 6 + TypeScript |
| 存储 | Dexie 4 → IndexedDB |
| PWA | `vite-plugin-pwa`（`autoUpdate`） |
| 部署 | 静态托管；推荐 Cloudflare Pages |

Node.js **22+**（与 Cloudflare Wrangler 要求对齐）。

## 当前能力（已可用）

- 今日入口：查看当天梦境、一键记新梦
- 新建 / 编辑梦境（标题、正文、情绪、清晰度、日期）；新建草稿落在 `localStorage`
- 时间线按日期分组
- 详情：查看、编辑、删除（级联删关联与解析会话）
- 手动关联：续梦 / 同主题 / 同人物 / 其他
- 解析：固定 3 题自问自答 + 可选「我的想法」小结（**非 AI**）
- 设置：导出 JSON / Markdown；安装 PWA 说明

## 明确不做（当前版）

- 云同步、多端账号、服务端存储
- **应用内语音转写 / ASR**（手机系统输入法已自带语音，正文可直接说写；不必再做录音转写）
- LLM 调用（仅有 stub 与 settings 字段预留）
- 意象图谱 / 梦线 Thread 管理页 / 对话模式（路由已占位，重定向首页）
- 数据导入（仅有导出）

## 设计语言（改 UI 时保持）

- 深色主题，暖金强调色 `#e0b07a`，背景 `#0a1016` 一带
- 字体：显示用 Fraunces，正文 Figtree（见 `index.html`）
- 移动优先，壳宽约 `480px`，底部导航常驻
- 样式集中在 `src/index.css`（无 Tailwind / CSS Modules）
