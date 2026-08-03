# 路线图与待办

对照公开 README / CHANGELOG 的版本规划，并细化「已完成 / 缺口 / 建议顺序」。

## 当前版（0.2）— 已完成

- [x] 文字记梦（新建 / 编辑 / 草稿）
- [x] 今日 + 时间线
- [x] 手动关联
- [x] 问答式自我解析（固定题 + 用户小结）
- [x] 可选 LLM 单梦出题 + AI 对照小结（设置页自备 Key）
- [x] JSON / Markdown 导出
- [x] PWA 基础配置与底栏导航
- [x] 深色视觉与移动端壳布局
- [x] Cloudflare Pages SPA 回退（`404.html`）
- [x] 局域网调试脚本（`dev:lan` / `dev-lan.bat`）
- [x] PWA 图标（`pwa-192.png` / `pwa-512.png`）

## 当前版仍建议补齐（小改动 / 体验）

| 项 | 说明 | 优先级建议 |
|----|------|------------|
| ~~PWA 图标文件~~ | 已补 `public/pwa-192.png`、`pwa-512.png`（`npm run icons` 可重生成） | 已完成 |
| 删除 / 编辑单条关联 | 详情页目前只能级联删 | 中 |
| 数据导入 | 从导出 JSON 恢复（覆盖/合并策略需设计） | 中 |
| ~~Settings 持久化占位 UI~~ | 0.2.0 已实现 AI 设置读写 | 已完成 |
| 关键词 / 润色字段 | `keywords`、`bodyPolished` 未用 | 随 B 一起做 |
| 时间线刷新 | Today 有 `focus` 刷新；Timeline 依赖重挂载 | 低 |

> **语音录入**：不单独实现。手机系统输入法自带语音即可写入正文。

## 版本 A — LLM 单梦解析（出题 + 小结）— 已完成（0.2.0）

- 正式方案：[llm.md](./llm.md) — 场景 1 已实现
- 提示词配置：`src/config/llm-prompts.json`（手改）；装配 `src/services/llm/prompts.ts`
- 实现：`llm/client.ts`、`llm/interpret.ts`；`stubs` re-export
- Settings：`aiEnabled` / `llmBaseUrl` / `llmApiKey` / `llmModel` + 测试连接
- 流程：可选 LLM 出题（过短/失败回退默认三题）→ 作答 → 可选 AI 小结；`userSummary` / `aiSummary` 分字段（Schema v2）
- 默认关闭 AI；需用户显式开启

## 版本 B — 输入辅助 / 关联规则 / 图谱 / 梦线

- Stub：`enrichDream`、`suggestLinks`（先规则，后 LLM）
- 路由占位：`/graph`、`/threads`
- `Thread` 表已存在：实现梦线 CRUD，并把 `Dream.threadId` / `Thread.dreamIds` 接上
- 图谱：基于 `links` + keywords 可视化；注意移动端交互
- 梦线/梦网 AI 解析：见方案场景 4（Thread 就绪后）

## 版本 C — 对话模式

- Stub：`chatTurn`
- 路由占位：`/chat`
- `DreamSource` 已含 `'chat'`
- 建议与 InterpretSession 消息结构复用或独立 `ChatSession` 表（升 schema）

## 功能点清单（按层）

### 产品 / 交互

- [x] AI 单梦出题 + 解析小结（可开关）
- [ ] 记梦输入辅助（整理 / 荐标题关键词情绪）
- [ ] 关联推荐（先关键词规则，后 LLM）
- [ ] 梦线（Thread）管理页
- [ ] 梦线 / 梦网 AI 解析
- [ ] 意象图谱页
- [ ] 对话模式
- [ ] 导入备份
- [ ] 单条关联管理
- [ ]（可选）搜索 / 按情绪筛选时间线

### 工程

- [x] PWA 图标资源齐全
- [x] Schema 升级策略文档化（见 [data-model.md](./data-model.md)；发版规范见 [versioning.md](./versioning.md)）
- [ ]（可选）简易 E2E / 冒烟测
- [ ]（可选）iOS 安装指引补充（Settings 目前偏安卓 Chrome）

## 刻意保持的原则（扩展时勿破坏）

1. **私密默认**：无后端也可完整体验；AI 为可选增强
2. **本地数据主权**：导出始终可用；导入需谨慎确认覆盖
3. **解析可离线**：固定题自问自答不依赖网络；AI 是附加层
4. **占位 API 集中在 `stubs.ts`**：落地时先实现服务再接线 UI，避免散落 fetch
