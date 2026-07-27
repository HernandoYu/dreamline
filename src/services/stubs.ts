import type { Dream, InterpretMessage } from '../types';

/** A1: 语音转写占位 */
export async function transcribeAudio(_blob: Blob): Promise<string> {
  throw new Error('语音转写将在下一版本提供');
}

/** A2: LLM 解析结论占位 */
export async function generateInterpretSummary(
  _messages: InterpretMessage[],
): Promise<string> {
  throw new Error('AI 解析结论将在后续版本提供');
}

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
