export type DreamSource = 'manual' | 'chat';

export type LinkType = 'continue' | 'theme' | 'person' | 'other';

export type Clarity = 'clear' | 'fuzzy' | 'fragment';

export type Mood =
  | 'calm'
  | 'warm'
  | 'joy'
  | 'sad'
  | 'lonely'
  | 'anxious'
  | 'fear'
  | 'angry'
  | 'confused'
  | 'absurd';

export interface Dream {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  title?: string;
  bodyRaw: string;
  bodyPolished?: string;
  mood: Mood[];
  clarity?: Clarity;
  keywords: string[];
  threadId?: string;
  source: DreamSource;
}

export interface DreamLink {
  id: string;
  fromDreamId: string;
  toDreamId: string;
  type: LinkType;
  note?: string;
  createdAt: number;
}

export interface Thread {
  id: string;
  title: string;
  dreamIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface InterpretMessage {
  role: 'system' | 'user';
  content: string;
  at: number;
}

export interface AiMeta {
  promptVersion: string;
  model: string;
  at: number;
}

export interface InterpretSession {
  id: string;
  dreamId: string;
  messages: InterpretMessage[];
  /** 本会话实际三题；缺省则视作 INTERPRET_QUESTIONS */
  questions?: string[];
  questionSource?: 'default' | 'llm';
  /** @deprecated 兼容旧数据；新写入用 userSummary */
  summary?: string;
  userSummary?: string;
  aiSummary?: string;
  aiMeta?: AiMeta;
  status: 'open' | 'done';
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  id: 'app';
  aiEnabled?: boolean;
  llmBaseUrl?: string;
  llmApiKey?: string;
  llmModel?: string;
}

/** 用户小结：优先 userSummary，回退旧 summary */
export function getUserSummary(session: InterpretSession): string | undefined {
  return session.userSummary ?? session.summary;
}

export const MOOD_LABELS: Record<Mood, string> = {
  calm: '平静',
  warm: '温暖',
  joy: '喜悦',
  sad: '伤感',
  lonely: '孤独',
  anxious: '焦虑',
  fear: '恐惧',
  angry: '愤怒',
  confused: '困惑',
  absurd: '荒诞',
};

export const MOOD_OPTIONS = Object.keys(MOOD_LABELS) as Mood[];

export const CLARITY_LABELS: Record<Clarity, string> = {
  clear: '清晰',
  fuzzy: '模糊',
  fragment: '碎片',
};

export const CLARITY_OPTIONS = Object.keys(CLARITY_LABELS) as Clarity[];

/** 列表 / 详情情绪芯片 class */
export function moodChipClass(mood: Mood): string {
  return `chip mood-${mood}`;
}

/** 记梦表单情绪选项 class */
export function moodChoiceClass(mood: Mood, on: boolean): string {
  return `choice choice-mood mood-${mood}${on ? ' on' : ''}`;
}

/** 清晰度标签（与情绪芯片区分） */
export function clarityTagClass(clarity: Clarity): string {
  return `clarity-tag clarity-${clarity}`;
}

export function clarityChoiceClass(clarity: Clarity, on: boolean): string {
  return `choice choice-clarity clarity-${clarity}${on ? ' on' : ''}`;
}

export const LINK_TYPE_LABELS: Record<LinkType, string> = {
  continue: '续梦',
  theme: '同主题',
  person: '同人物',
  other: '其他',
};

export const INTERPRET_QUESTIONS = [
  '最近现实里，有什么事一直放在心上？',
  '这两天的身体或睡眠状态怎么样？',
  '梦里最强烈的情绪，你觉得可能和什么有关？',
] as const;