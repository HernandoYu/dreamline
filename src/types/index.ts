export type DreamSource = 'manual' | 'voice' | 'chat';

export type LinkType = 'continue' | 'theme' | 'person' | 'other';

export type Clarity = 'clear' | 'fuzzy' | 'fragment';

export type Mood =
  | 'calm'
  | 'warm'
  | 'anxious'
  | 'fear'
  | 'absurd'
  | 'sad'
  | 'joy'
  | 'confused';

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

export interface InterpretSession {
  id: string;
  dreamId: string;
  messages: InterpretMessage[];
  summary?: string;
  status: 'open' | 'done';
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  id: 'app';
  aiEnabled?: boolean;
  llmBaseUrl?: string;
  llmApiKey?: string;
  asrProvider?: string;
  asrApiKey?: string;
}

export const MOOD_LABELS: Record<Mood, string> = {
  calm: '平静',
  warm: '温暖',
  anxious: '焦虑',
  fear: '恐惧',
  absurd: '荒诞',
  sad: '伤感',
  joy: '喜悦',
  confused: '困惑',
};

export const CLARITY_LABELS: Record<Clarity, string> = {
  clear: '清晰',
  fuzzy: '模糊',
  fragment: '碎片',
};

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
