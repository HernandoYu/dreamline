/**
 * 提示词装配：文案与调参以 `src/config/llm-prompts.json` 为准，便于手改。
 * 改 JSON 后无需改本文件（除非增减场景键）。
 */
import promptsConfig from '../../config/llm-prompts.json';

export type PromptSceneKey =
  | 'interpretQuestions'
  | 'interpretSummary'
  | 'enrichDream'
  | 'suggestLinks'
  | 'threadSummary'
  | 'chat';

type SceneConfig = {
  version: string;
  temperature: number;
  maxTokens: number;
  system: string;
  userTemplate: string;
  minBodyLength?: number;
  maxDreams?: number;
};

type LlmPromptsConfig = {
  shared: { systemPersona: string };
  interpretQuestions: SceneConfig;
  interpretSummary: SceneConfig;
  enrichDream: SceneConfig;
  suggestLinks: SceneConfig;
  threadSummary: SceneConfig;
  chat: SceneConfig;
};

const config = promptsConfig as LlmPromptsConfig;

/** 将 `{{key}}` 替换为 vars；缺省键替换为空串 */
export function fillTemplate(
  template: string,
  vars: Record<string, string | number | undefined | null>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = vars[key];
    return v == null ? '' : String(v);
  });
}

export function getSceneConfig(scene: PromptSceneKey): SceneConfig {
  return config[scene];
}

export function getPromptVersion(scene: PromptSceneKey): string {
  return config[scene].version;
}

/** 出题正文最短字数（trim 后），低于则走默认三题 */
export function getInterpretQuestionsMinBodyLength(): number {
  return config.interpretQuestions.minBodyLength ?? 50;
}

export function getThreadMaxDreams(): number {
  return config.threadSummary.maxDreams ?? 8;
}

export function buildSceneMessages(
  scene: PromptSceneKey,
  vars: Record<string, string | number | undefined | null>,
): { system: string; user: string; version: string; temperature: number; maxTokens: number } {
  const sceneCfg = config[scene];
  const withPersona = {
    persona: config.shared.systemPersona,
    ...vars,
  };
  return {
    system: fillTemplate(sceneCfg.system, withPersona),
    user: fillTemplate(sceneCfg.userTemplate, withPersona),
    version: sceneCfg.version,
    temperature: sceneCfg.temperature,
    maxTokens: sceneCfg.maxTokens,
  };
}

/** 供调试或设置页展示：当前配置快照（不含拼装结果） */
export function getPromptsConfigSnapshot(): LlmPromptsConfig {
  return config;
}
