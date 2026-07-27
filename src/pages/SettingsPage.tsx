import { useState } from 'react';
import { exportJson, exportMarkdown } from '../services/export';

export function SettingsPage() {
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }

  async function onExportJson() {
    await exportJson();
    showToast('已导出 JSON');
  }

  async function onExportMd() {
    await exportMarkdown();
    showToast('已导出 Markdown');
  }

  return (
    <main className="page">
      <div className="top-bar">
        <h1>设置</h1>
      </div>

      <section className="settings-block panel">
        <h2>导出数据</h2>
        <p>
          梦境保存在本机浏览器中。建议定期导出备份；清除网站数据会导致记录丢失。
        </p>
        <div className="btn-row">
          <button
            type="button"
            className="btn primary"
            onClick={() => void onExportJson()}
          >
            导出 JSON
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => void onExportMd()}
          >
            导出 Markdown
          </button>
        </div>
      </section>

      <section className="settings-block panel">
        <h2>添加到主屏幕</h2>
        <p>
          安卓 Chrome：打开菜单 →「添加到主屏幕」或「安装应用」。之后可像 App
          一样从图标进入。
        </p>
      </section>

      <section className="settings-block panel">
        <h2>关于</h2>
        <p>
          梦笺（Dreamline）· 文字版。语音转写、AI 解析与意象图谱将在后续版本加入。
        </p>
        <p>
          解析问答仅供自我对照，不是专业心理服务，也不是算命。
        </p>
      </section>

      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
