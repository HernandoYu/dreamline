# AGENTS.md

梦笺（Dreamline）— 私密梦境日记 H5 / PWA。数据在浏览器 IndexedDB，无后端。

## 文档地图

| 读什么 | 何时 |
|--------|------|
| [docs/overview.md](docs/overview.md) | 产品边界、技术栈、设计语言 |
| [docs/architecture.md](docs/architecture.md) | 目录、路由、模块职责、部署 |
| [docs/data-model.md](docs/data-model.md) | 动数据 / Schema 前必读 |
| [docs/roadmap.md](docs/roadmap.md) | 别把后续大功能塞进小修复 |
| [docs/versioning.md](docs/versioning.md) | 发版 / bump 版本号 |
| [docs/llm.md](docs/llm.md) | LLM 方案（场景 1 已实现；2～4 待做） |
| [CHANGELOG.md](CHANGELOG.md) | 对外变更日志 |

## 常用命令

```bash
npm install
npm run dev          # 本机
npm run dev:lan      # 局域网（手机调试）；Windows 也可双击 dev-lan.bat
npm run build        # tsc --noEmit + vite build
npm run icons        # 由根目录 icon.png 生成 PWA 图标
```

需要 Node.js **22+**。

## 约束

- 不要引入后端或必选云服务（除非用户明确要求）
- 不要把 API Key 写进代码或可提交配置；用 `AppSettings`（IndexedDB）或本地 `.env`
- 页面内 `useState` + 直接 `db.*`；不要无故加 Redux/Zustand
- 样式改 `src/index.css`；保持深色 + 暖金，勿换「紫白 AI 风」
- 新路由挂到 `Layout` 下；大功能可先占路由（参考 `/graph`）
- AI 能力：先实现/替换 `src/services/stubs.ts`，再接线 UI
- **不要**做应用内语音转写 / ASR；语音靠系统输入法

## 改库

1. `src/types/index.ts`
2. `src/db/index.ts` 升高 version 并写迁移（保留旧 `version(n)`）
3. 更新 `export.ts` 与 [docs/data-model.md](docs/data-model.md)
4. 按 [docs/versioning.md](docs/versioning.md) 决定是否 bump 应用版本

## 常见入口

| 任务 | 文件 |
|------|------|
| 记梦表单 | `pages/DreamFormPage.tsx` |
| 详情 / 删除 / 关联 | `pages/DreamDetailPage.tsx` |
| 关联弹层 | `components/LinkDreamModal.tsx` |
| 解析问答 | `pages/InterpretPage.tsx` + `INTERPRET_QUESTIONS` / LLM 出题 |
| LLM 客户端 / 解析 | `services/llm/client.ts`、`interpret.ts`、`config/llm-prompts.json` |
| 导出 | `services/export.ts` |
| 设置 | `pages/SettingsPage.tsx`（含 AI Key） |
| 底栏 | `components/Layout.tsx` |
| PWA / 构建 | `vite.config.ts` |

## 提交与验收

- 用户未要求时不要 `git commit` / 开 PR；改动保持最小
- 公开变更写 [CHANGELOG.md](CHANGELOG.md)
- 验收：≈390px 主流程（记梦 → 详情 → 关联 → 解析 → 导出）；删梦后级联清理；`npm run build` 通过
