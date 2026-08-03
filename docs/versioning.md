# 版本规范与发布操作

面向开发者与 Agent。约定「发哪个号、改哪些文件、怎么验收」。

三种「版本」不要混用：

| 名称 | 当前位置 | 含义 |
|------|----------|------|
| **应用版本** | `package.json` → `version` | 产品对外/对内的发布号（SemVer） |
| **Dexie Schema** | `src/db/index.ts` → `this.version(n)` | 浏览器 IndexedDB 结构号 |
| **导出格式** | `src/services/export.ts` → JSON `version` | 备份文件兼容号 |

多数功能迭代只动 **应用版本**。改表结构才动 Schema；改备份字段才动导出格式。后两者的细则见 [data-model.md](./data-model.md)。

---

## 1. 应用版本（SemVer）

当前：`0.2.0`（LLM 单梦解析）。

格式：`MAJOR.MINOR.PATCH`

| 位 | 何时加 | 本项目示例 |
|----|--------|------------|
| **PATCH** `0.1.x` | 修 bug、文案、样式、图标、小体验，不改数据形状 | 删关联体验、PWA 图标、时间线刷新 |
| **MINOR** `0.x.0` | 向后兼容的新能力；旧数据仍可用 | 导入备份、设置页 AI 开关（默认关） |
| **MAJOR** `x.0.0` | 破坏性变更：强制迁库、弃用旧导出、产品形态大变 | 云同步必选、旧 JSON 无法导入等 |

### 与路线图的对应（建议，非强制）

| 路线图阶段 | 建议应用版本起点 |
|------------|------------------|
| 当前文字版收口 | `0.1.x` |
| A LLM 解析 | `0.2.0` |
| B 意象 / 图谱 / 梦线 | `0.3.0` |
| C 对话模式 | `0.4.0` |
| 正式对外稳定（可选） | `1.0.0` |

同一阶段内的修补用 PATCH（如 `0.2.1`）。

### 版本号要改到哪里

至少：

1. `package.json` 的 `"version"`
2. **根目录 `CHANGELOG.md`**（对外可见；把 `[Unreleased]` 收成新版本段落）
3. （建议）设置页「关于」若展示版本，与 `package.json` 保持一致  
   - 当前 Settings 若未展示版本号，发版时可顺手加上，从 `import.meta.env` 或写死同步均可；优先单一来源
4. `docs/roadmap.md`：若跨阶段，更新「当前版」描述
5. 根目录 `README.md`：若公开说明了「当前能力」，一并改

**不必**为纯文档改动 bump 应用版本。

---

## 2. 什么时候必须升 Schema / 导出格式

| 变更类型 | 应用版本 | Dexie Schema | 导出 JSON `version` |
|----------|----------|--------------|---------------------|
| UI / bug / 文案 | PATCH 或按需 | 否 | 否 |
| 新功能，仅用已有字段 | MINOR | 否 | 否 |
| 新可选字段，读写兼容 | MINOR | 通常否* | 通常否* |
| 新表 / 新索引 / 改主键 | MINOR 或 MAJOR | **是** | 视导出是否带新表 |
| 拆分/重命名已有字段 | 常 MAJOR | **是** | **是** |
| 仅改导出结构、库不变 | PATCH/MINOR | 否 | **是** |

\* 若只在对象上多写可选字段、不改 Dexie `.stores()`，可不升 Schema；但导出若希望旧导入器能识别，仍建议在文档里说明「导出仍为 format v1，多字段可忽略」。

升 Schema / 导出格式时的操作清单 → [data-model.md § Schema 升级策略](./data-model.md#schema-升级策略)。

---

## 3. 发版操作清单（推荐流程）

### A. 开发收尾

- [ ] 功能在本机 +（如有）手机局域网验证主路径
- [ ] `npm run build` 通过
- [ ] 若改了 `icon.png`：已跑 `npm run icons`
- [ ] 若改了 DB：已按 `data-model.md` 升 version、写迁移、更新 changelog
- [ ] 若改了导出：已 bump JSON `version` 并更新文档

### B. 定版本号

- [ ] 按第 1 节选定 `x.y.z`
- [ ] 修改 `package.json` → `version`
- [ ] 更新根目录 `CHANGELOG.md`（对外）
- [ ] 更新设置页 / README / `docs/roadmap.md`（按需）
- [ ] 若升了 Schema / 导出格式：同步 `docs/data-model.md` 变更记录

### C. Git（需你明确要求时再由 Agent 执行）

```bash
# 示例：提交与打 tag（按需）
git add -A
git commit -m "release: v0.1.1 — 说明本次要点"
git tag v0.1.1
# git push && git push --tags   # 仅在你要求推送时
```

Tag 建议与 `package.json` 一致：`v0.1.1`。

### D. 部署（Cloudflare Pages）

- Build：`npm run build`
- Output：`dist/`
- 确认未使用会触发循环的 `_redirects` SPA 规则（见 [architecture.md](./architecture.md)）
- 部署后用线上 HTTPS 测：打开、记一条梦、导出；安卓可测「添加到主屏幕」与图标

### E. PWA 缓存注意

`vite-plugin-pwa` 为 `autoUpdate`。发版后用户可能仍短暂看到旧壳：

- 测新图标 / 新前端时：关标签重开，或清站点数据 / 卸载 PWA 再装
- 重大破坏性更新：在发版说明里写一句「请重新打开或清除站点数据」

### F. 对外 Changelog

**公开变更日志只维护根目录 [`CHANGELOG.md`](../CHANGELOG.md)**。

发版时：

1. 把开发期间记在 `[Unreleased]` 下的条目移到新版本标题下，如 `## [0.1.1] - YYYY-MM-DD`
2. 按 Added / Changed / Fixed / Removed 等分类；涉及迁库或备份格式时写明 Schema / 导出 version
3. 更新文末 compare / tag 链接（`v0.x.y`）
4. 清空或保留空的 `[Unreleased]` 分区，供下一轮累积

本文末「版本历史」表仅作速查；对外以 `CHANGELOG.md` 为准。

---

## 4. 版本历史（速查）

对外详情见仓库根目录 [`CHANGELOG.md`](../CHANGELOG.md)。

| 应用版本 | 日期 | Schema | 导出格式 | 摘要 |
|----------|------|--------|----------|------|
| 0.1.0 | 2026-07 | 1 | 1 | 初始文字版 |

（后续发版请追加行，并同步更新 `CHANGELOG.md`。）

---

## 5. Agent 发版时注意

- **不要**在用户未要求时自行 `commit` / `tag` / `push` / 改生产配置
- bump 版本前先确认：本次是 PATCH 还是 MINOR（问一句也可以）
- 改库必须联动：`types` → `db` 升 version → `export` → `docs/data-model.md` changelog
- 公开变更写入根目录 `CHANGELOG.md`
