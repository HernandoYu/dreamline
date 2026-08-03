# 梦笺 · Dreamline

记梦如笺，串梦成线。

私密梦境日记（H5 / PWA）。文字版：记录、时间线、手动关联、问答式自我对照解析、本地导出；可选接入 OpenAI 兼容 LLM（如 DeepSeek）做单梦出题与对照小结。

数据保存在浏览器 IndexedDB，无后端；AI Key 由用户在设置页自备，默认关闭。

## Quick Start

需要 Node.js 22+。

```bash
npm install
npm run dev
```

构建：`npm run build`（产物在 `dist/`）。部署说明见 [docs/architecture.md](docs/architecture.md)。

安卓 Chrome 访问后，可用菜单「添加到主屏幕」。语音录入使用手机系统输入法即可。

## 更多

- 变更日志：[CHANGELOG.md](./CHANGELOG.md)
- 路线图：[docs/roadmap.md](docs/roadmap.md)
- 开发文档：[docs/](docs/)
- Agent 指引：[AGENTS.md](./AGENTS.md)
