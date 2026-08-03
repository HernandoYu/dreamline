import type { AppSettings } from '../../types';

export const DEFAULT_LLM_BASE_URL = 'https://api.deepseek.com/v1';
export const DEFAULT_LLM_MODEL = 'deepseek-chat';

/** AI 已开启且具备直连所需的 URL + Key */
export function isLlmReady(settings: AppSettings | undefined): boolean {
  if (!settings?.aiEnabled) return false;
  const key = settings.llmApiKey?.trim();
  const base = (settings.llmBaseUrl?.trim() || DEFAULT_LLM_BASE_URL).replace(
    new RegExp('/+$'),
    '',
  );
  return Boolean(key && base);
}

export function resolveLlmBaseUrl(settings: AppSettings): string {
  return (settings.llmBaseUrl?.trim() || DEFAULT_LLM_BASE_URL).replace(
    new RegExp('/+$'),
    '',
  );
}

export function resolveLlmModel(settings: AppSettings): string {
  return settings.llmModel?.trim() || DEFAULT_LLM_MODEL;
}

