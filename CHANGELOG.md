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
- 本地导出：JSON 与 Markdown
- PWA 支持（可添加到主屏幕）；深色移动端界面
- 局域网开发启动方式（`npm run dev:lan`）

### 技术说明

- 应用版本：`0.1.0`
- IndexedDB Schema：`1`
- 导出 JSON 格式：`1`
- 数据仅存于浏览器本地，无后端、无账号

[Unreleased]: https://github.com/HernandoYu/dreamline/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/HernandoYu/dreamline/releases/tag/v0.1.0
