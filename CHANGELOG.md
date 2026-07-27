# Changelog

本文件记录梦笺（Dreamline）对外可见的版本变更，遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

格式说明：

- **新增**：新功能
- **变更**：既有行为或体验调整
- **修复**：缺陷修复
- **移除**：删除的能力
- 涉及本地数据库结构或备份格式时，在条目中注明 Schema / 导出格式版本

---

## [Unreleased]

### 计划中

- 语音转写（A1）
- LLM 解析结论（A2）
- 意象图谱 / 梦线（B）
- 对话模式（C）

---

## [0.1.0] - 2026-07-27

初始文字版发布。

### 新增

- 今日入口：查看当天梦境、快速记梦
- 梦境新建 / 编辑（标题、正文、情绪、清晰度、日期）；新建草稿本地暂存
- 时间线按日期分组浏览
- 梦境详情：查看、编辑、删除（级联清理关联与解析会话）
- 手动关联梦境（续梦 / 同主题 / 同人物 / 其他）
- 问答式自我对照解析（固定三题 + 可选「我的想法」小结，不依赖外部 AI）
- 设置页：导出入口、添加到主屏幕说明、关于信息
- 本地导出：JSON 与 Markdown
- PWA 支持（可添加到主屏幕）；深色移动端界面
- 品牌应用图标（月牙与金线意象）：`favicon.png`、`pwa-192.png`、`pwa-512.png`（保留圆角透明）
- 局域网开发启动：`npm run dev:lan`；Windows 可双击 `dev-lan.bat`
- 图标重生成脚本：`npm run icons`（由根目录 `icon.png` 导出各尺寸）

### 变更

- 站点图标由 SVG 改为与 PWA 一致的 PNG 品牌图

### 修复

- Cloudflare Pages：去掉会触发无限循环的 `_redirects` SPA 规则，改为构建时生成 `404.html` 做路由回退
- Cloudflare 构建：不再强制使用 npmmirror registry
- 部署环境要求与 Wrangler 对齐为 Node.js 22+

### 技术说明

- 应用版本：`0.1.0`
- IndexedDB Schema：`1`
- 导出 JSON 格式：`1`
- 数据仅存于浏览器本地，无后端、无账号
- 推荐托管：Cloudflare Pages（Build：`npm run build`，Output：`dist/`；创建 Pages 项目，不要选 Workers）

[Unreleased]: https://github.com/HernandoYu/dreamline/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/HernandoYu/dreamline/releases/tag/v0.1.0
