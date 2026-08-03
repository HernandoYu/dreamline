# LLM 接入方案

> **状态：场景 1（单梦出题 + 小结）已实现（应用 `0.2.0`）。**  
> 提示词与调参以仓库内配置为准：[`src/config/llm-prompts.json`](../src/config/llm-prompts.json)（可手改）；装配见 [`src/services/llm/prompts.ts`](../src/services/llm/prompts.ts)。  
> 客户端：[`src/services/llm/client.ts`](../src/services/llm/client.ts)；解析：[`src/services/llm/interpret.ts`](../src/services/llm/interpret.ts)。  
> 场景 2～4 仍待实现。

## 概述

以 OpenAI 兼容 Chat Completions、浏览器端自备 Key（现有 `AppSettings`）接入 LLM。按使用路径分期：

1. **单梦解析**（先出题 → 再小结）
2. **记梦输入辅助**（整理零碎内容）
3. **关联推荐**（初期关键词，后期再 LLM）
4. **梦线 / 梦网解析**（多梦一并对照）

提示词集中版本化，落在配置文件；各期复用同一 `llm/client`。对话模式仍为远期能力，不挡主路径。

## 原则（与产品一致）

- **默认关闭**：`aiEnabled` 默认 `false`；未开启时全流程可纯离线完成。
- **自备 Key、无自建业务后端**：设置页配置 `llmBaseUrl` + `llmApiKey`，浏览器直连 OpenAI 兼容 `/v1/chat/completions`。
- **离线主路径不破**：固定默认三题 + 用户「我的想法」始终可用；AI 是增强层，不是门槛。
- **隐私明示**：开启并调用时，梦境正文与问答会发往用户填写的 API 地址；Key 只存 IndexedDB。
- **提示词在配置文件、不进设置页**：文案与 temperature / maxTokens 等写在 `llm-prompts.json`，改完即可随构建生效；设置页只管开关、URL、Key、model。用户侧自定义 prompt 留后续。
- **风格一致**：解析类输出骨架写在配置的 `system` 里，换题不换腔；改骨架时同步 bump 对应 `version` 字段。

```mermaid
flowchart TB
  subgraph path1 [1 单梦解析]
    Dream[梦正文 + 分类关键词] --> Short{正文过短?}
    Short -->|是| DefQ[默认三题 INTERPRET_QUESTIONS]
    Short -->|否且 AI 开| GenQ[LLM 生成 3 问]
    Short -->|否且 AI 关| DefQ
    GenQ --> QA[用户作答]
    DefQ --> QA
    QA --> UserSum[用户小结]
    UserSum --> AiSum[可选：AI 解析小结]
  end
  subgraph path2 [2 输入辅助]
    Draft[零碎正文] --> Assist[整理 / 荐标题关键词情绪]
  end
  subgraph path3 [3 关联]
    KW[关键词重合] --> LinkUI[推荐关联]
    LinkUI -.后期.-> LlmLink[LLM 关联度]
  end
  subgraph path4 [4 梦线梦网]
    Linked[已关联多梦] --> Multi[一并解析]
  end
```

---

## 功能点：使用场景顺序 × 分期

| 顺序 | 场景 | 做法摘要 | 入口 UI | 对应 stub / 模块 | 建议版本 |
|------|------|----------|---------|------------------|----------|
| **1a** | 单梦出题 | 传入正文 + 分类/关键词；返回 3 问；过短或未开 AI → 默认题 | `InterpretPage` 开场 | `generateInterpretQuestions` | `0.2.0` |
| **1b** | 单梦解析小结 | 第二次传入三题答案（+ 可选用户想法）→ 固定骨架小结 | 解析完成 / 回顾页 | `generateInterpretSummary` | `0.2.0` |
| **2** | 输入辅助 | 整理零碎正文；荐标题、关键词、情绪、清晰度 | 记梦表单「整理一下」 | `enrichDream` | `0.3.x` |
| **3** | 关联推荐 | **初期**：关键词 / 情绪重合；**后期**：LLM 类型 + 理由 | `LinkDreamModal` | `suggestLinks` | 规则随 B；LLM 随 B+ |
| **4** | 梦线 / 梦网解析 | 已关联多梦一次对照 | 梦线详情 / 图谱选中 | `generateThreadSummary` | `0.3.x`～`0.4.x` |
| 远期 | 对话模式 | 多轮推进觉察 | `/chat` | `chatTurn` | 更后 |

**第一期明确不做**：流式打字机、多模型路由、服务端代理、设置页自定义 system prompt、关联推荐的 LLM 版。

---

## 提示词配置（手改入口）

| 文件 | 职责 |
|------|------|
| [`src/config/llm-prompts.json`](../src/config/llm-prompts.json) | **唯一文案源**：共用人设、各场景 `system` / `userTemplate`、`version`、temperature、maxTokens、出题字数门槛等 |
| [`src/services/llm/prompts.ts`](../src/services/llm/prompts.ts) | 读取 JSON、`{{var}}` 替换、导出 `buildSceneMessages` |

**JSON 结构要点**：

- `shared.systemPersona`：所有场景经 `{{persona}}` 注入。
- 各场景键：`interpretQuestions` / `interpretSummary` / `enrichDream` / `suggestLinks` / `threadSummary` / `chat`。
- `userTemplate` 占位符用双花括号，例如 `{{bodyRaw}}`、`{{qaBlock}}`；缺省为空串。
- 改文案或骨架后，请同步修改该场景的 `version`（写入日后的 `aiMeta.promptVersion`），便于对比效果。

**当前版本号**：

| 场景 | version |
|------|---------|
| 出题 | `interpret-questions@1` |
| 小结 | `interpret-summary@2` |
| 输入辅助 | `enrich-dream@1` |
| 关联推荐 | `suggest-links@1` |
| 梦线解析 | `thread-summary@1` |
| 对话 | `chat@1` |

**调参**（默认值在 JSON，可直接改）：

| 场景 | temperature | max_tokens | 其它 |
|------|-------------|------------|------|
| 出题 | 0.5 | 400 | `minBodyLength`: 50 |
| 小结 | 0.6 | 600 | — |
| 输入辅助 | 0.3 | 500 | — |
| 关联推荐 | 0.4 | 500 | — |
| 梦线解析 | 0.6 | 900 | `maxDreams`: 8 |
| 对话 | 0.7 | 800 | — |

---

## 场景 1 — 单梦解析（两段式）

相对现状（写死 `INTERPRET_QUESTIONS` → 作答 → 用户小结）：**可选动态出题 + 固定骨架小结**，离线路径不变。

### 1a 出题

**触发**：进入解析且 `aiEnabled`、配置齐全、正文 trim 后长度 ≥ `interpretQuestions.minBodyLength`。

**输出**：严格 JSON `{"questions":["…","…","…"]}`（约束写在配置 `system`）。

**回退**：未开 AI / 配置不全 / 过短 / 调用失败 / JSON 不合法 → `INTERPRET_QUESTIONS`。

**数据**（Schema 升级时写入 `InterpretSession`）：

```ts
questionSource: 'default' | 'llm';
questions: string[]; // 本会话实际三题
```

### 1b 解析小结

**触发**：三题走完；可先填「我的想法」；再点「生成 AI 小结」（可覆盖，需确认）。

骨架与字数约束见配置 `interpretSummary.system`；user 侧用 `userTemplate`（含 `{{qaBlock}}` 等）。

### 交互

1. 开解析：尝试 1a → 三题（或默认题）→ 逐步作答。
2. 「完成」只保存用户侧（QA + `userSummary`）。
3. AI 开且配置齐：显示「生成 AI 小结」→ `aiSummary` + `aiMeta`。
4. 回顾页分区展示；免责声明含「AI 仅供对照」。
5. 错误 Toast，不破坏已存用户内容；出题失败静默回退默认题。

---

## 场景 2 — 输入辅助（记梦整理）

扩展 `enrichDream`。入口：`DreamFormPage`「整理一下」。输出 JSON 字段见配置；UI 预填可改，不静默覆盖 `bodyRaw`。

---

## 场景 3 — 关联推荐（关键词先行）

### 3a 规则版（先做）

关键词 / 情绪 / 近日期打分；`LinkDreamModal` 顶部推荐；用户确认建链。

### 3b LLM 版（后期）

规则初筛后的候选 + 配置 `suggestLinks`；确认后建链，不直接写库。

---

## 场景 4 — 梦线 / 梦网解析

Thread / 图谱就绪后启用。输入条数上限见 `threadSummary.maxDreams`。输出骨架见配置。落库优先挂 `Thread.aiSummary` / `aiMeta`。

---

## 架构落点（代码）

已有：

- `src/config/llm-prompts.json` — 提示词与调参
- `src/services/llm/prompts.ts` — 装配

已建（场景 1）：

- `src/services/llm/client.ts` — `chatCompletion` / `testLlmConnection`，读 `db.settings`
- `src/services/llm/config.ts` — DeepSeek 默认 URL/model、`isLlmReady`
- `src/services/llm/interpret.ts` — 出题 + 单梦小结
- `stubs.ts` re-export `generateInterpretQuestions` / `generateInterpretSummary`

待建：

- `src/services/llm/enrich.ts` — 场景 2
- `src/services/llm/suggestLinks.ts` — 先规则，后 LLM
- `src/services/llm/threadInterpret.ts` — 场景 4

设置：

- `SettingsPage`：开关、Base URL、API Key、model、连通性测试（已实现）
- `AppSettings`：`llmModel?: string`（已实现）

数据（Schema **升到 2+**，细则写 [data-model.md](./data-model.md)）：

```ts
// InterpretSession
questions?: string[];
questionSource?: 'default' | 'llm';
summary?: string;       // 兼容旧：视作用户小结
userSummary?: string;
aiSummary?: string;
aiMeta?: { promptVersion: string; model: string; at: number };

// AppSettings
llmModel?: string;

// Thread（场景 4）
aiSummary?: string;
aiMeta?: { promptVersion: string; model: string; at: number };
```

迁移：`summary` → `userSummary`（若存在）。导出 JSON format bump。

---

## 设置页文案要点

- 开关：启用 AI（默认关）
- Base URL 示例：`https://api.deepseek.com/v1`
- Model：占位 `deepseek-chat`
- Key：password；「测试连接」
- 隐私：开启后，整理 / 出题 / 解析会将相关正文发往你填写的地址

---

## 实现后同步

- 本文状态：场景 1 已实现（见文首）；场景 2～4 仍待做
- 已更新 [roadmap.md](./roadmap.md)、[data-model.md](./data-model.md)
- 根目录 `CHANGELOG.md` + `package.json` → `0.2.0`

---

## 建议实现顺序

**A / 0.2.0 — 场景 1**

1. Settings 读写 + 测试连接 + `llmModel`
2. `llm/client.ts` + 接线已有 `prompts.ts`
3. Schema：`questions` / `questionSource` / `userSummary` / `aiSummary` / `aiMeta`
4. InterpretPage：动态题 + 回退 + AI 小结
5. changelog / roadmap

**B / 0.3.x — 场景 2 + 3a + Thread 壳**

6. 记梦「整理一下」
7. `suggestLinks` 规则版
8. 梦线 CRUD 后接场景 4

**B+ / 0.4.x**

9. 梦线解析；可选 LLM 关联
10. 对话模式更后

---

## 定稿取舍

- 出题：LLM 可选 + 过短/失败回退默认三题；题面可变、自答属性不变。
- 关联：关键词/规则先行，避免早期强依赖模型。
- 梦线解析单列场景 4，不塞进单梦小结接口。
- 提示词以 JSON 配置为源，便于手改；不进设置页 UI。
