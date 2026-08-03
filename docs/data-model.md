# 数据模型

权威类型定义：`src/types/index.ts`  
Schema：`src/db/index.ts`（Dexie version **2**）  
导出格式：`src/services/export.ts`（JSON `version` **2**）  
应用版本与发版流程见 [versioning.md](./versioning.md)。

## 表一览

| 表 | 主键 / 索引 | UI 使用 |
|----|-------------|--------|
| `dreams` | `id, date, createdAt, updatedAt, threadId, source` | 是 |
| `links` | `id, fromDreamId, toDreamId, type, createdAt` | 是（创建/展示） |
| `interpretSessions` | `id, dreamId, status, updatedAt` | 是 |
| `threads` | `id, updatedAt` | 否（仅导出） |
| `settings` | `id`（固定 `'app'`） | 是（AI 设置） |

## Dream

```ts
id, date /* YYYY-MM-DD */, createdAt, updatedAt
title?, bodyRaw, bodyPolished?   // polish 未用
mood: Mood[]                     // 多选；含愤怒 angry、孤独 lonely
clarity?: Clarity                // 展示用虚线标签，与情绪胶囊区分
keywords: string[]               // 新建恒为 []
threadId?                        // 未接线
source: 'manual' | 'chat'  // 目前只写 manual；语音靠系统输入法，无 'voice'
```

- 新建 / 更新：`DreamFormPage`
- 删除：`DreamDetailPage` 事务内删 dream + 相关 links + interpretSessions

## DreamLink

```ts
fromDreamId, toDreamId
type: 'continue' | 'theme' | 'person' | 'other'
note?, createdAt
```

- 详情页双向展示（`from` 或 `to` 命中当前梦）
- 无单独「删除关联」入口（随梦删除级联）

## InterpretSession

```ts
dreamId
messages: { role: 'system' | 'user', content, at }[]
questions?: string[]                      // 本会话实际三题
questionSource?: 'default' | 'llm'
summary?                                  // 兼容旧字段；新写入同步 userSummary
userSummary?                              // 用户「我的想法」
aiSummary?                                // AI 对照小结
aiMeta?: { promptVersion, model, at }
status: 'open' | 'done'
```

- 出题：AI 开且配置齐、正文足够长时尝试 LLM；否则 / 失败用 `INTERPRET_QUESTIONS`
- 优先恢复同梦的 `open` 会话；完成后可再开新会话
- 回顾：带 `?session=<id>` 只读；可生成 / 覆盖 AI 小结
- 读取用户小结请用 `getUserSummary(session)`

## Thread（预留）

```ts
title, dreamIds[], createdAt, updatedAt
```

用于后续「梦线」聚合；当前无写入。

## AppSettings

```ts
id: 'app'
aiEnabled?       // 默认关
llmBaseUrl?      // 默认 https://api.deepseek.com/v1
llmApiKey?
llmModel?        // 默认 deepseek-chat
```

设置页提供开关、URL、Key、Model、测试连接；导出 JSON 会带上该表（可能含 Key）。

## ID 与日期

- `createId(prefix)` → `prefix_<uuid>`（`src/utils/id.ts`）
- 常用前缀：`dream`、`link`、`interp`（以及未来 `thread` 等）
- `todayKey()` / `formatDateLabel` / `formatTime` / `previewText`（`src/utils/date.ts`）

## 导出格式

- **JSON** `version: 2`：字段含 `exportedAt`、`version`、`dreams`、`links`、`threads`、`interpretSessions`、`settings`
- **Markdown**：按日期倒序输出正文、情绪、关联、解析问答、我的想法、AI 小结（无独立 format version）

改导出结构时：bump JSON `version`，并在下方「导出格式变更记录」写明旧文件如何处理。

---

## Schema 升级策略

### 原则

1. **永远不要**在已发布的 `version(1)` 上直接改 `.stores()` 定义来「覆盖」结构；应新增 `version(2)`（或更高）。
2. Dexie 会按用户本地当前版本依次执行中间版本的 `upgrade`；**保留历史 `version(n).stores(...)` 声明**。
3. 新字段优先做成**可选**，或在 `upgrade` 里填默认值，避免旧记录读出来是 `undefined` 导致 UI 崩溃。
4. 破坏性改名 / 拆字段：在 `upgrade` 里复制数据，必要时保留旧字段一段时间再删。
5. Schema 升级常伴随应用 **MINOR/MAJOR**；同步检查导出 JSON `version` 是否要 bump（见 [versioning.md](./versioning.md)）。

### 标准操作步骤（每次升 Schema）

1. 改 `src/types/index.ts`（类型与文案常量）
2. 在 `src/db/index.ts`：
   - 保留已有 `this.version(1).stores({...})`
   - 追加 `this.version(2).stores({...}).upgrade(async (tx) => { ... })`
3. 改所有读写该结构的页面 / 服务
4. 若导出内容变了：改 `src/services/export.ts` 的 `version`，并考虑导入兼容（有导入功能时）
5. **立刻更新本文档**：
   - 文首「Dexie version **n**」
   - 「表一览」与相关实体说明
   - 下方 **Schema 变更记录** 追加一行
6. 本地验证：
   - 空库：冷启动正常
   - 旧数据：用发版前的库（或手动造 v1 数据）打开新代码，确认迁移后列表/详情正常
7. 应用版本按 [versioning.md](./versioning.md) bump，并在发版说明中提及「需自动迁库」

### 不要做的事

- 让用户清站点数据来「解决」升级（仅作最后手段，且需明示会丢本地梦）
- 只改 TypeScript 接口、不升 Dexie version，却依赖新索引查询
- 升 Schema 却不更新本文 changelog（后续 Agent 会误判当前结构）

---

## Schema 变更记录

| Schema | 应用版本（起） | 日期 | 变更摘要 | 迁移要点 |
|--------|----------------|------|----------|----------|
| **1** | 0.1.0 | 2026-07 | 初始：dreams / links / threads / interpretSessions / settings | — |
| **2** | 0.2.0 | 2026-08 | InterpretSession 增 questions / userSummary / aiSummary / aiMeta；AppSettings 增 llmModel | `summary` → `userSummary`；无索引变更 |

（每次 `this.version(n)` 增加时追加一行；勿删历史行。）

---

## 导出格式变更记录

| 导出 version | 应用版本（起） | 日期 | 变更摘要 | 旧文件兼容 |
|--------------|----------------|------|----------|------------|
| **1** | 0.1.0 | 2026-07 | 初始全表 JSON + Markdown 导出 | — |
| **2** | 0.2.0 | 2026-08 | 会话含 AI 字段；settings 含 llmModel；Markdown 含 AI 小结 | 旧 JSON 仍可读字段；暂无导入 |

（bump `export.ts` 里 `version` 时追加一行。）