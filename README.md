# 梦笺 · Dreamline

记梦如笺，串梦成线。

私密梦境日记（H5 / PWA）。文字版：记录、时间线、手动关联、问答式自我对照解析、本地导出。

数据保存在浏览器 IndexedDB，无后端、无外部 AI。

## 开发

需要 Node.js 22+（Cloudflare 部署用的 Wrangler 也要求 22+）。

```bash
npm install
npm run dev
```

安卓 Chrome 访问后，可用菜单「添加到主屏幕」。

## 构建

```bash
npm run build
npm run preview
```

将 `dist/` 部署到任意静态托管（需 HTTPS 以便安装为 PWA）。

### Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- Production branch: `main`
- 请创建 **Pages** 项目（不要选 Workers）
- 构建产物含 `404.html`（与 `index.html` 相同），用于 SPA 路由回退；**不要**使用 `public/_redirects` 的 `/* /index.html 200` 规则（会触发 Cloudflare 无限循环错误）

## 版本规划

- **当前**：文字记梦 + 关联 + 解析问答存档（见 [CHANGELOG.md](./CHANGELOG.md)）
- **A1**：语音转写
- **A2**：LLM 解析结论
- **B / C**：意象图谱 / 对话模式
