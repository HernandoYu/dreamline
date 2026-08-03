import type { Dream, InterpretMessage } from '../types';

export {
  generateInterpretQuestions,
  generateInterpretSummary,
} from './llm/interpret';

/** B: 意象提炼占位 */
export async function enrichDream(
  _dream: Dream,
): Promise<{ bodyPolished?: string; keywords: string[] }> {
  return { keywords: [] };
}

/** B: 关联推荐占位 */
export async function suggestLinks(_dream: Dream): Promise<Dream[]> {
  return [];
}

/** C: 对话回合占位 */
export async function chatTurn(
  _messages: InterpretMessage[],
): Promise<{ reply: string; actions?: unknown[] }> {
  return { reply: '对话模式将在后续版本提供' };
}