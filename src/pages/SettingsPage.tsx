import { useEffect, useState } from 'react';
import { db } from '../db';
import type { AppSettings } from '../types';
import {
  DEFAULT_LLM_BASE_URL,
  DEFAULT_LLM_MODEL,
} from '../services/llm/config';
import { testLlmConnection } from '../services/llm/client';
import { exportJson, exportMarkdown } from '../services/export';
import packageJson from '../../package.json';
const emptySettings: AppSettings = {
  id: 'app',
  aiEnabled: false,
  llmBaseUrl: DEFAULT_LLM_BASE_URL,
  llmApiKey: '',
  llmModel: DEFAULT_LLM_MODEL,
};

type StatusKind = 'ok' | 'err' | 'info';

export function SettingsPage() {
  const [toast, setToast] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(emptySettings);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [aiStatus, setAiStatus] = useState<{
    kind: StatusKind;
    text: string;
  } | null>(null);

  useEffect(() => {
    void (async () => {
      const stored = await db.settings.get('app');
      setSettings({
        ...emptySettings,
        ...stored,
        llmBaseUrl: stored?.llmBaseUrl || DEFAULT_LLM_BASE_URL,
        llmModel: stored?.llmModel || DEFAULT_LLM_MODEL,
      });
      setReady(true);
    })();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  async function persist(next: AppSettings) {
    setSaving(true);
    try {
      await db.settings.put(next);
      setSettings(next);
      setAiStatus({ kind: 'ok', text: 'AI 设置已保存到本机' });
      showToast('已保存');
    } finally {
      setSaving(false);
    }
  }

  async function onSaveAi() {
    const next: AppSettings = {
      id: 'app',
      aiEnabled: settings.aiEnabled,
      llmBaseUrl: settings.llmBaseUrl?.trim() || DEFAULT_LLM_BASE_URL,
      llmApiKey: settings.llmApiKey?.trim() || '',
      llmModel: settings.llmModel?.trim() || DEFAULT_LLM_MODEL,
    };
    await persist(next);
  }

  async function onTest() {
    if (!settings.llmApiKey?.trim()) {
      setAiStatus({ kind: 'err', text: '请先填写 API Key' });
      showToast('请先填写 API Key');
      return;
    }

    setTesting(true);
    setAiStatus({ kind: 'info', text: '正在请求 DeepSeek…' });
    try {
      const msg = await testLlmConnection({
        id: 'app',
        llmBaseUrl: settings.llmBaseUrl?.trim() || DEFAULT_LLM_BASE_URL,
        llmApiKey: settings.llmApiKey.trim(),
        llmModel: settings.llmModel?.trim() || DEFAULT_LLM_MODEL,
      });
      setAiStatus({ kind: 'ok', text: msg });
      showToast(msg);
    } catch (err) {
      const text =
        err instanceof Error
          ? err.message || '连接失败'
          : '连接失败（未知错误）';
      // Failed to fetch 多为 CORS / 网络 / 地址错误
      const hint =
        /failed to fetch|networkerror|load failed/i.test(text)
          ? `${text}。请检查 Base URL、网络，或浏览器控制台是否有 CORS 报错`
          : text;
      setAiStatus({ kind: 'err', text: hint });
      showToast(hint);
    } finally {
      setTesting(false);
    }
  }

  async function onExportJson() {
    await exportJson();
    showToast('已导出 JSON');
  }

  async function onExportMd() {
    await exportMarkdown();
    showToast('已导出 Markdown');
  }

  if (!ready) {
    return (
      <main className="page">
        <p className="empty">加载中…</p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="top-bar">
        <h1>设置</h1>
      </div>

      <section className="settings-block panel">
        <h2>AI 解析</h2>
        <p>
          默认关闭。开启后，出题与解析小结会将相关梦境正文发往你填写的 API
          地址。Key 只保存在本机浏览器，不会上传到梦笺服务器（本应用无后端）。
        </p>
        <div className="field">
          <label htmlFor="aiEnabled">启用 AI</label>
          <select
            id="aiEnabled"
            value={settings.aiEnabled ? '1' : '0'}
            onChange={(e) =>
              setSettings((s) => ({
                ...s,
                aiEnabled: e.target.value === '1',
              }))
            }
          >
            <option value="0">关闭</option>
            <option value="1">开启</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="llmBaseUrl">Base URL</label>
          <input
            id="llmBaseUrl"
            value={settings.llmBaseUrl ?? ''}
            onChange={(e) =>
              setSettings((s) => ({ ...s, llmBaseUrl: e.target.value }))
            }
            placeholder={DEFAULT_LLM_BASE_URL}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="llmModel">Model</label>
          <input
            id="llmModel"
            value={settings.llmModel ?? ''}
            onChange={(e) =>
              setSettings((s) => ({ ...s, llmModel: e.target.value }))
            }
            placeholder={DEFAULT_LLM_MODEL}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="llmApiKey">API Key</label>
          <input
            id="llmApiKey"
            type="password"
            value={settings.llmApiKey ?? ''}
            onChange={(e) =>
              setSettings((s) => ({ ...s, llmApiKey: e.target.value }))
            }
            placeholder="sk-…"
            autoComplete="off"
          />
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="btn primary"
            disabled={saving}
            onClick={() => void onSaveAi()}
          >
            {saving ? '保存中…' : '保存 AI 设置'}
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={testing}
            onClick={() => void onTest()}
          >
            {testing ? '测试中…' : '测试连接'}
          </button>
        </div>
        {aiStatus ? (
          <p className={`settings-status ${aiStatus.kind}`}>
            {aiStatus.text}
          </p>
        ) : null}
      </section>

      <section className="settings-block panel">
        <h2>导出数据</h2>
        <p>
          梦境保存在本机浏览器中。建议定期导出备份；清除网站数据会导致记录丢失。导出
          JSON 可能包含 API Key，分享前请注意。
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
          梦笺（Dreamline）· v{packageJson.version}。可选用 OpenAI 兼容接口（如
          DeepSeek）做单梦出题与解析小结。手机可用系统输入法语音录入正文。
        </p>
        <p>
          解析问答仅供自我对照，不是专业心理服务，也不是算命。AI 仅供对照。
        </p>
      </section>

      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
