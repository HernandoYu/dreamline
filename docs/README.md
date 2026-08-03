# 梦笺 · 开发文档

面向开发者与 Agent。产品简介见根目录 [`README.md`](../README.md)；Agent 短指引见 [`AGENTS.md`](../AGENTS.md)。

| 文档 | 用途 |
|------|------|
| [overview.md](./overview.md) | 产品定位、技术栈、当前能力边界 |
| [architecture.md](./architecture.md) | 目录结构、路由、模块职责、构建与部署 |
| [data-model.md](./data-model.md) | 类型、IndexedDB、Schema 升级与变更记录 |
| [roadmap.md](./roadmap.md) | 已完成 / 待做 / 版本规划 |
| [versioning.md](./versioning.md) | 应用版本 SemVer、发版清单与操作步骤 |
| [llm.md](./llm.md) | **LLM 接入方案（已定稿；功能未实现）**；提示词见 `src/config/llm-prompts.json` |
| （仓库根）[CHANGELOG.md](../CHANGELOG.md) | **对外**版本变更日志 |

本地局域网调试：根目录 `dev-lan.bat` 或 `npm run dev:lan`。
