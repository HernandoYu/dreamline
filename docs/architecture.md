# 架构与目录

## 顶层

```
dreamline/
├── public/                 # favicon.png、pwa-192.png、pwa-512.png（可由根目录 icon.png 生成）
├── src/
│   ├── main.tsx            # 入口 + PWA registerSW
│   ├── App.tsx             # 路由
│   ├── index.css           # 全局样式与设计 token
│   ├── pages/              # 页面
│   ├── components/         # Layout、LinkDreamModal
│   ├── db/                 # Dexie 实例与 schema
│   ├── types/              # 领域类型与文案常量
│   ├── config/             # 静态配置（如 llm-prompts.json）
│   ├── services/           # export、stubs、llm（prompts 已落地）
│   └── utils/              # id、date 工具
├── docs/                   # 开发文档
├── AGENTS.md               # Agent 短指引
├── vite.config.ts          # React + PWA + Cloudflare 404 回退
├── package.json            # scripts: dev / dev:lan / build / preview
├── dev-lan.bat             # Windows 局域网调试一键启动
├── README.md               # 产品简介 + Quick Start
└── CHANGELOG.md            # 对外变更日志
```

## 路由（`src/App.tsx`）

全部挂在 `Layout` 下（含底部导航）。

| 路径 | 页面 | 说明 |
|------|------|------|
| `/` | TodayPage | 今日 |
| `/timeline` | TimelinePage | 时间线 |
| `/settings` | SettingsPage | 设置 / 导出 |
| `/dream/new` | DreamFormPage | 新建 |
| `/dream/:id` | DreamDetailPage | 详情 |
| `/dream/:id/edit` | DreamFormPage | 编辑 |
| `/dream/:id/interpret` | InterpretPage | 解析问答（可选 `?session=`） |
| `/threads` `/graph` `/chat` | → `/` | 后续版本占位 |
| `*` | → `/` | 兜底 |

## 模块职责

| 模块 | 职责 | 注意 |
|------|------|------|
| `pages/*` | 页面 UI + 直接读写 `db` | 无独立状态库；页面内 `useState` + Dexie |
| `components/Layout` | 壳 + 底栏 | 表单/详情页也会显示底栏 |
| `components/LinkDreamModal` | 创建关联 | 仅新增，无删改单条关联 UI |
| `db/index.ts` | DB 名 `dreamline`，version `1` | 改 schema 需升 version + 迁移 |
| `types/index.ts` | Dream / Link / Thread / Interpret / Settings | 含情绪、关联类型、解析题文案 |
| `services/export.ts` | JSON / MD 导出下载 | 无导入 |
| `config/llm-prompts.json` | LLM 提示词与调参（手改） | 方案见 [llm.md](./llm.md) |
| `services/llm/prompts.ts` | 读取配置并装配 messages | client / 业务调用尚未接线 |
| `services/stubs.ts` | A/B/C 占位 API（LLM / 意象 / 对话；无 ASR） | **当前无任何页面 import** |

## 数据流（简图）

```
UI (pages)
   │  read/write
   ▼
Dexie (IndexedDB: dreamline)
   │
   ├── dreams
   ├── links
   ├── interpretSessions
   ├── threads      ← 表已建，UI 未用
   └── settings     ← 表已建，UI 未用

新建草稿 ──► localStorage key: dreamline:draft
导出     ──► Blob 下载（不经服务器）
```

## 构建与部署要点

- `npm run build`：`tsc --noEmit` + `vite build`
- Cloudflare Pages：输出 `dist/`；插件会复制 `index.html` → `404.html` 做 SPA 回退
- Build command：`npm run build`；Output directory：`dist`；Production branch：`main`
- 请创建 **Pages** 项目（不要选 Workers）
- **不要**用 `public/_redirects` 的 `/* /index.html 200`（Cloudflare 会无限循环）
- PWA 安装需要 HTTPS（本地可用 localhost；真机局域网调试为 HTTP，安装能力受限）

## 已知缺口（架构相关）

- `threads`、`settings` 仅参与导出，业务页未接线
