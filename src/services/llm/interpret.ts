import type { AiMeta, Dream } from '../../types';
import {
  CLARITY_LABELS,
  INTERPRET_QUESTIONS,
  MOOD_LABELS,
} from '../../types';
import { db } from '../../db';
import { chatCompletion } from './client';
import { isLlmReady } from './config';
import {
  buildSceneMessages,
  getInterpretQuestionsMinBodyLength,
} from './prompts';

export type QuestionSource = 'default' | 'llm';

export type InterpretQuestionsResult = {
  questions: string[];
  source: QuestionSource;
};

function dreamPromptVars(dream: Dream): Record<string, string> {
  return {
    date: dream.date,
    title: dream.title?.trim() || '无题',
    moods: dream.mood.map((m) => MOOD_LABELS[m]).join('、') || '未标注',
    clarity: dream.clarity ? CLARITY_LABELS[dream.clarity] : '未标注',
    keywords: dream.keywords.length ? dream.keywords.join('、') : '无',
    bodyRaw: dream.bodyRaw.trim(),
  };
}

function defaultQuestions(): InterpretQuestionsResult {
  return {
    questions: [...INTERPRET_QUESTIONS],
    source: 'default',
  };
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error('无法解析 JSON');
  }
}

function parseQuestionsPayload(raw: string): string[] | null {
  try {
    const data = extractJsonObject(raw) as { questions?: unknown };
    if (!Array.isArray(data.questions) || data.questions.length !== 3) {
      return null;
    }
    const questions = data.questions.map((q) => String(q).trim());
    if (questions.some((q) => !q)) return null;
    return questions;
  } catch {
    return null;
  }
}

/** 场景 1a：生成三问；未就绪 / 过短 / 失败时回退默认题 */
export async function generateInterpretQuestions(
  dream: Dream,
): Promise<InterpretQuestionsResult> {
  const settings = await db.settings.get('app');
  const body = dream.bodyRaw.trim();
  const minLen = getInterpretQuestionsMinBodyLength();

  if (!isLlmReady(settings) || body.length < minLen) {
    return defaultQuestions();
  }

  try {
    const built = buildSceneMessages('interpretQuestions', dreamPromptVars(dream));
    const { content } = await chatCompletion({
      system: built.system,
      user: built.user,
      temperature: built.temperature,
      maxTokens: built.maxTokens,
    });
    const questions = parseQuestionsPayload(content);
    if (!questions) return defaultQuestions();
    return { questions, source: 'llm' };
  } catch {
    return defaultQuestions();
  }
}

export type InterpretSummaryInput = {
  dream: Dream;
  qa: { q: string; a: string }[];
  userSummary?: string;
};

export type InterpretSummaryResult = {
  summary: string;
  aiMeta: AiMeta;
};

/** 场景 1b：AI 解析小结 */
export async function generateInterpretSummary(
  input: InterpretSummaryInput,
): Promise<InterpretSummaryResult> {
  const qaBlock = input.qa
    .map((pair, i) => '问' + (i + 1) + '：' + pair.q + '\n答：' + pair.a)
    .join('\n\n');

  const built = buildSceneMessages('interpretSummary', {
    ...dreamPromptVars(input.dream),
    qaBlock,
    userSummary: input.userSummary?.trim() || '',
  });

  const { content, model } = await chatCompletion({
    system: built.system,
    user: built.user,
    temperature: built.temperature,
    maxTokens: built.maxTokens,
  });

  return {
    summary: content,
    aiMeta: {
      promptVersion: built.version,
      model,
      at: Date.now(),
    },
  };
}