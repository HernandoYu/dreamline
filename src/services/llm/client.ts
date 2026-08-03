import { db } from '../../db';
import type { AppSettings } from '../../types';
import {
  isLlmReady,
  resolveLlmBaseUrl,
  resolveLlmModel,
} from './config';

export type ChatCompletionParams = {
  system: string;
  user: string;
  temperature: number;
  maxTokens: number;
  model?: string;
};

export type ChatCompletionResult = {
  content: string;
  model: string;
};

async function loadSettings(): Promise<AppSettings> {
  const settings = await db.settings.get('app');
  if (!settings || !isLlmReady(settings)) {
    throw new Error('请先在设置中启用 AI 并填写 API Key');
  }
  return settings;
}

/** OpenAI 兼容 Chat Completions（浏览器直连用户配置的 Base URL） */
export async function chatCompletion(
  params: ChatCompletionParams,
): Promise<ChatCompletionResult> {
  const settings = await loadSettings();
  const baseUrl = resolveLlmBaseUrl(settings);
  const model = params.model ?? resolveLlmModel(settings);
  const apiKey = settings.llmApiKey!.trim();
  const endpoint = baseUrl + '/chat/completions';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey,
    },
    body: JSON.stringify({
      model,
      temperature: params.temperature,
      max_tokens: params.maxTokens,
      messages: [
        { role: 'system', content: params.system },
        { role: 'user', content: params.user },
      ],
    }),
  });

  if (!res.ok) {
    let detail = '';
    try {
      const errBody = (await res.json()) as {
        error?: { message?: string };
      };
      detail = errBody.error?.message ?? '';
    } catch {
      detail = await res.text().catch(() => '');
    }
    throw new Error(
      detail
        ? 'LLM 请求失败（' + res.status + '）：' + detail
        : 'LLM 请求失败（' + res.status + '）',
    );
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    model?: string;
  };
  const content = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (!content) {
    throw new Error('LLM 返回空内容');
  }

  return { content, model: data.model ?? model };
}

/** 设置页连通性测试 */
export async function testLlmConnection(
  settings: AppSettings,
): Promise<string> {
  if (!settings.llmApiKey?.trim()) {
    throw new Error('请填写 API Key');
  }
  const baseUrl = resolveLlmBaseUrl(settings);
  const model = resolveLlmModel(settings);
  const apiKey = settings.llmApiKey.trim();
  const endpoint = baseUrl + '/chat/completions';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 16,
      messages: [{ role: 'user', content: '回复两个字：你好' }],
    }),
  });

  if (!res.ok) {
    let detail = '';
    try {
      const errBody = (await res.json()) as {
        error?: { message?: string };
      };
      detail = errBody.error?.message ?? '';
    } catch {
      detail = await res.text().catch(() => '');
    }
    throw new Error(
      detail
        ? '连接失败（' + res.status + '）：' + detail
        : '连接失败（' + res.status + '）',
    );
  }

  return '连接成功（' + model + '）';
}